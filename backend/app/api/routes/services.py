import math
from decimal import Decimal
from typing import Literal

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy import asc, desc, func, or_, select
from sqlalchemy.orm import Session

from app.api.deps import require_admin
from app.core.db import get_db
from app.core.exceptions import NotFoundError
from app.models import Booking, Service, User
from app.schemas.common import PaginatedResponse
from app.schemas.service import ServiceCreate, ServiceRead, ServiceUpdate

router = APIRouter(prefix="/services", tags=["Services"])

SORT_COLUMNS = {
    "created_at": Service.created_at,
    "price": Service.price,
    "name": Service.name,
    "duration_minutes": Service.duration_minutes,
}


@router.get("", response_model=PaginatedResponse[ServiceRead])
def list_services(
    search: str | None = Query(default=None, max_length=100),
    category: str | None = Query(default=None, max_length=80),
    active_only: bool = Query(default=True),
    min_price: Decimal | None = Query(default=None, ge=0),
    max_price: Decimal | None = Query(default=None, ge=0),
    sort_by: Literal["created_at", "price", "name", "duration_minutes"] = "created_at",
    sort_order: Literal["asc", "desc"] = "desc",
    page: int = Query(default=1, ge=1),
    limit: int = Query(default=10, ge=1, le=100),
    db: Session = Depends(get_db),
) -> PaginatedResponse[ServiceRead]:
    filters = []
    if active_only:
        filters.append(Service.is_active.is_(True))
    if category:
        filters.append(func.lower(Service.category) == category.strip().lower())
    if min_price is not None:
        filters.append(Service.price >= min_price)
    if max_price is not None:
        filters.append(Service.price <= max_price)
    if search:
        pattern = f"%{search.strip()}%"
        filters.append(
            or_(Service.name.ilike(pattern), Service.description.ilike(pattern), Service.category.ilike(pattern))
        )

    total = db.scalar(select(func.count(Service.id)).where(*filters)) or 0
    order_col = SORT_COLUMNS[sort_by]
    order_expr = asc(order_col) if sort_order == "asc" else desc(order_col)

    rows = db.scalars(
        select(Service).where(*filters).order_by(order_expr).offset((page - 1) * limit).limit(limit)
    ).all()

    return PaginatedResponse(
        items=[ServiceRead.model_validate(item) for item in rows],
        total=total,
        page=page,
        limit=limit,
        pages=max(1, math.ceil(total / limit)),
    )


@router.get("/{service_id}", response_model=ServiceRead)
def get_service(service_id: int, db: Session = Depends(get_db)) -> ServiceRead:
    service = db.get(Service, service_id)
    if not service:
        raise NotFoundError("Service not found")
    return ServiceRead.model_validate(service)


@router.post("", response_model=ServiceRead, status_code=status.HTTP_201_CREATED)
def create_service(
    payload: ServiceCreate,
    _: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> ServiceRead:
    service = Service(
        name=payload.name.strip(),
        description=payload.description.strip(),
        category=payload.category.strip(),
        price=payload.price,
        duration_minutes=payload.duration_minutes,
        is_active=payload.is_active,
    )
    db.add(service)
    db.commit()
    db.refresh(service)
    return ServiceRead.model_validate(service)


@router.patch("/{service_id}", response_model=ServiceRead)
def update_service(
    service_id: int,
    payload: ServiceUpdate,
    _: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> ServiceRead:
    service = db.get(Service, service_id)
    if not service:
        raise NotFoundError("Service not found")

    updates = payload.model_dump(exclude_unset=True)
    for field, value in updates.items():
        if isinstance(value, str):
            value = value.strip()
        setattr(service, field, value)

    db.commit()
    db.refresh(service)
    return ServiceRead.model_validate(service)


@router.delete("/{service_id}", response_model=dict)
def delete_service(
    service_id: int,
    _: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> dict:
    service = db.get(Service, service_id)
    if not service:
        raise NotFoundError("Service not found")

    booking_count = db.scalar(select(func.count(Booking.id)).where(Booking.service_id == service_id)) or 0
    if booking_count > 0:
        service.is_active = False
        db.commit()
        return {"detail": "Service has existing bookings and was deactivated", "deactivated": True}

    db.delete(service)
    db.commit()
    return {"detail": "Service deleted", "deactivated": False}
