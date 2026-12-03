from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field

from app.models import BookingStatus
from app.schemas.service import ServiceSummary
from app.schemas.user import UserSummary


class BookingCreate(BaseModel):
    service_id: int
    scheduled_at: datetime
    notes: str | None = Field(default=None, max_length=1000)


class BookingStatusUpdate(BaseModel):
    status: BookingStatus


class BookingRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    customer_id: int
    service_id: int
    scheduled_at: datetime
    status: BookingStatus
    notes: str | None
    total_price: Decimal
    created_at: datetime
    updated_at: datetime
    service: ServiceSummary
    customer: UserSummary


class AdminStats(BaseModel):
    total_services: int
    active_services: int
    total_bookings: int
    pending_bookings: int
    confirmed_bookings: int
    completed_bookings: int
    total_customers: int
    total_revenue: Decimal
