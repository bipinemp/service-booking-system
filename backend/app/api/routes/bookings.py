import math
from datetime import date, datetime, time, timezone
from typing import Literal

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy import asc, desc, func, select
from sqlalchemy.orm import Session, joinedload

from app.api.deps import get_current_user
from app.core.db import get_db
from app.models import Booking, BookingStatus, User
from app.schemas.booking import BookingCreate, BookingRead
from app.schemas.common import PaginatedResponse
from app.services import booking_service

router = APIRouter(prefix="/bookings", tags=["Bookings"])

SORT_COLUMNS = {
    "created_at": Booking.created_at,
    "scheduled_at": Booking.scheduled_at,
    "total_price": Booking.total_price,
}


@router.post("", response_model=BookingRead, status_code=status.HTTP_201_CREATED)
def create_booking(
    payload: BookingCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> BookingRead:
    booking = booking_service.create_booking(db, current_user, payload)
    return BookingRead.model_validate(booking)


@router.get("", response_model=PaginatedResponse[BookingRead])
def list_my_bookings(
    status_filter: BookingStatus | None = Query(default=None, alias="status"),
    date_from: date | None = Query(default=None),
    date_to: date | None = Query(default=None),
    sort_by: Literal["created_at", "scheduled_at", "total_price"] = "created_at",
    sort_order: Literal["asc", "desc"] = "desc",
    page: int = Query(default=1, ge=1),
    limit: int = Query(default=10, ge=1, le=100),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> PaginatedResponse[BookingRead]:
    filters = [Booking.customer_id == current_user.id]
    if status_filter:
        filters.append(Booking.status == status_filter)
    if date_from:
        filters.append(Booking.scheduled_at >= datetime.combine(date_from, time.min, tzinfo=timezone.utc))
    if date_to:
        filters.append(Booking.scheduled_at <= datetime.combine(date_to, time.max, tzinfo=timezone.utc))

    total = db.scalar(select(func.count(Booking.id)).where(*filters)) or 0
    order_col = SORT_COLUMNS[sort_by]
    order_expr = asc(order_col) if sort_order == "asc" else desc(order_col)

    rows = db.scalars(
        select(Booking)
        .options(joinedload(Booking.service), joinedload(Booking.customer))
        .where(*filters)
        .order_by(order_expr)
        .offset((page - 1) * limit)
        .limit(limit)
    ).all()

    return PaginatedResponse(
        items=[BookingRead.model_validate(item) for item in rows],
        total=total,
        page=page,
        limit=limit,
        pages=max(1, math.ceil(total / limit)),
    )


@router.get("/{booking_id}", response_model=BookingRead)
def get_booking(
    booking_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> BookingRead:
    booking = booking_service.get_booking_for_user(db, booking_id, current_user)
    return BookingRead.model_validate(booking)


@router.post("/{booking_id}/cancel", response_model=BookingRead)
def cancel_booking(
    booking_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> BookingRead:
    booking = booking_service.cancel_booking(db, booking_id, current_user)
    return BookingRead.model_validate(booking)
