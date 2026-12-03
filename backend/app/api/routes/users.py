import math

from fastapi import APIRouter, Depends, Query
from sqlalchemy import desc, func, select
from sqlalchemy.orm import Session

from app.api.deps import require_admin
from app.core.db import get_db
from app.models import User, UserRole
from app.schemas.common import PaginatedResponse
from app.schemas.user import UserRead

router = APIRouter(prefix="/users", tags=["Users"])


@router.get("", response_model=PaginatedResponse[UserRead])
def list_users(
    role: UserRole | None = Query(default=None),
    page: int = Query(default=1, ge=1),
    limit: int = Query(default=20, ge=1, le=100),
    _: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> PaginatedResponse[UserRead]:
    filters = []
    if role:
        filters.append(User.role == role)

    total = db.scalar(select(func.count(User.id)).where(*filters)) or 0
    rows = db.scalars(
        select(User).where(*filters).order_by(desc(User.created_at)).offset((page - 1) * limit).limit(limit)
    ).all()

    return PaginatedResponse(
        items=[UserRead.model_validate(item) for item in rows],
        total=total,
        page=page,
        limit=limit,
        pages=max(1, math.ceil(total / limit)),
    )
