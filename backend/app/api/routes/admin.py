import math
from datetime import date, datetime, time, timezone
from decimal import Decimal
from typing import Literal

from fastapi import APIRouter, Depends, Query
from sqlalchemy import asc, desc, func, or_, select
from sqlalchemy.orm import Session, joinedload

from app.api.deps import require_admin
from app.core.db import get_db
from app.models import Booking, BookingStatus, Service, User, UserRole
from app.schemas.booking import AdminStats, BookingRead, BookingStatusUpdate
from app.schemas.common import PaginatedResponse
from app.services import booking_service

router = APIRouter(prefix="/admin", tags=["Admin"])

SORT_COLUMNS = {
    "created_at": Booking.created_at,
    "scheduled_at": Booking.scheduled_at,
    "total_price": Booking.total_price,
    "status": Booking.status,
}


@router.get("/bookings", response_model=PaginatedResponse[BookingRead])
def list_all_bookings(
    status_filter: BookingStatus | None = Query(default=None, alias="status"),
    scheduled_date: date | None = Query(default=None, alias="date"),
    date_from: date | None = Query(default=None),
    date_to: date | None = Query(default=None),
    search: str | None = Query(default=None, max_length=100),
    sort_by: Literal["created_at", "scheduled_at", "total_price", "status"] = "created_at",
    sort_order: Literal["asc", "desc"] = "desc",
    page: int = Query(default=1, ge=1),
    limit: int = Query(default=10, ge=1, le=100),
    _: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> PaginatedResponse[BookingRead]:
    stmt = select(Booking).join(Booking.service).join(Booking.customer)
    count_stmt = select(func.count(Booking.id)).join(Booking.service).join(Booking.customer)

    filters = []
    if status_filter:
        filters.append(Booking.status == status_filter)
    if scheduled_date:
        filters.append(Booking.scheduled_at >= datetime.combine(scheduled_date, time.min, tzinfo=timezone.utc))
        filters.append(Booking.scheduled_at <= datetime.combine(scheduled_date, time.max, tzinfo=timezone.utc))
    if date_from:
        filters.append(Booking.scheduled_at >= datetime.combine(date_from, time.min, tzinfo=timezone.utc))
    if date_to:
        filters.append(Booking.scheduled_at <= datetime.combine(date_to, time.max, tzinfo=timezone.utc))
    if search:
        pattern = f"%{search.strip()}%"
        filters.append(or_(User.full_name.ilike(pattern), User.email.ilike(pattern), Service.name.ilike(pattern)))

    total = db.scalar(count_stmt.where(*filters)) or 0
    order_col = SORT_COLUMNS[sort_by]
    order_expr = asc(order_col) if sort_order == "asc" else desc(order_col)

    rows = db.scalars(
        stmt.options(joinedload(Booking.service), joinedload(Booking.customer))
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


@router.patch("/bookings/{booking_id}/status", response_model=BookingRead)
def update_booking_status(
    booking_id: int,
    payload: BookingStatusUpdate,
    _: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> BookingRead:
    booking = booking_service.update_booking_status(db, booking_id, payload.status)
    return BookingRead.model_validate(booking)


@router.get("/stats", response_model=AdminStats)
def get_admin_stats(_: User = Depends(require_admin), db: Session = Depends(get_db)) -> AdminStats:
    total_services = db.scalar(select(func.count(Service.id))) or 0
    active_services = db.scalar(select(func.count(Service.id)).where(Service.is_active.is_(True))) or 0
    total_bookings = db.scalar(select(func.count(Booking.id))) or 0
    pending_bookings = (
        db.scalar(select(func.count(Booking.id)).where(Booking.status == BookingStatus.PENDING)) or 0
    )
    confirmed_bookings = (
        db.scalar(select(func.count(Booking.id)).where(Booking.status == BookingStatus.CONFIRMED)) or 0
    )
    completed_bookings = (
        db.scalar(select(func.count(Booking.id)).where(Booking.status == BookingStatus.COMPLETED)) or 0
    )
    total_customers = db.scalar(select(func.count(User.id)).where(User.role == UserRole.CUSTOMER)) or 0
    total_revenue = db.scalar(
        select(func.coalesce(func.sum(Booking.total_price), 0)).where(Booking.status == BookingStatus.COMPLETED)
    ) or Decimal("0.00")

    return AdminStats(
        total_services=total_services,
        active_services=active_services,
        total_bookings=total_bookings,
        pending_bookings=pending_bookings,
        confirmed_bookings=confirmed_bookings,
        completed_bookings=completed_bookings,
        total_customers=total_customers,
        total_revenue=Decimal(total_revenue),
    )
