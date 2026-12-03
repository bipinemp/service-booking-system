from datetime import UTC, datetime

from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from app.core.exceptions import AppError, ConflictError, ForbiddenError, NotFoundError
from app.models import Booking, BookingStatus, Service, User, UserRole
from app.schemas.booking import BookingCreate

ALLOWED_TRANSITIONS: dict[BookingStatus, set[BookingStatus]] = {
    BookingStatus.PENDING: {BookingStatus.CONFIRMED, BookingStatus.CANCELLED},
    BookingStatus.CONFIRMED: {BookingStatus.IN_PROGRESS, BookingStatus.CANCELLED},
    BookingStatus.IN_PROGRESS: {BookingStatus.COMPLETED},
    BookingStatus.COMPLETED: set(),
    BookingStatus.CANCELLED: set(),
}

CANCELLABLE_STATUSES = {BookingStatus.PENDING, BookingStatus.CONFIRMED}


def _ensure_utc(dt: datetime) -> datetime:
    return dt.replace(tzinfo=UTC) if dt.tzinfo is None else dt.astimezone(UTC)


def create_booking(db: Session, customer: User, payload: BookingCreate) -> Booking:
    service = db.get(Service, payload.service_id)
    if not service:
        raise NotFoundError("Service not found")
    if not service.is_active:
        raise AppError("Service is currently unavailable for booking")

    scheduled_utc = _ensure_utc(payload.scheduled_at)
    if scheduled_utc <= datetime.now(UTC):
        raise AppError("Scheduled time must be in the future")

    booking = Booking(
        customer_id=customer.id,
        service_id=service.id,
        scheduled_at=scheduled_utc,
        status=BookingStatus.PENDING,
        notes=payload.notes.strip() if payload.notes else None,
        total_price=service.price,
    )
    db.add(booking)
    db.commit()
    return get_booking_or_404(db, booking.id)


def get_booking_or_404(db: Session, booking_id: int) -> Booking:
    stmt = (
        select(Booking)
        .options(joinedload(Booking.service), joinedload(Booking.customer))
        .where(Booking.id == booking_id)
    )
    booking = db.scalar(stmt)
    if not booking:
        raise NotFoundError("Booking not found")
    return booking


def get_booking_for_user(db: Session, booking_id: int, user: User) -> Booking:
    booking = get_booking_or_404(db, booking_id)
    if user.role != UserRole.ADMIN and booking.customer_id != user.id:
        raise ForbiddenError("You can only access your own bookings")
    return booking


def cancel_booking(db: Session, booking_id: int, user: User) -> Booking:
    booking = get_booking_for_user(db, booking_id, user)
    if booking.status not in CANCELLABLE_STATUSES:
        raise ConflictError(f"Cannot cancel a booking with status {booking.status.value}")

    booking.status = BookingStatus.CANCELLED
    db.commit()
    return get_booking_or_404(db, booking.id)


def update_booking_status(db: Session, booking_id: int, new_status: BookingStatus) -> Booking:
    stmt = select(Booking).where(Booking.id == booking_id).with_for_update()
    booking = db.scalar(stmt)
    if not booking:
        raise NotFoundError("Booking not found")

    if booking.status == new_status:
        return get_booking_or_404(db, booking.id)

    allowed = ALLOWED_TRANSITIONS.get(booking.status, set())
    if new_status not in allowed:
        raise ConflictError(f"Invalid status transition from {booking.status.value} to {new_status.value}")

    booking.status = new_status
    db.commit()
    return get_booking_or_404(db, booking.id)
