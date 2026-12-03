from collections.abc import Generator

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import Session, sessionmaker
from sqlalchemy.pool import StaticPool

from app.core.db import Base, get_db
from app.core.security import create_access_token, hash_password
from app.main import app
from app.models import Service, User, UserRole

TEST_DATABASE_URL = "sqlite://"

engine = create_engine(
    TEST_DATABASE_URL,
    connect_args={"check_same_thread": False},
    poolclass=StaticPool,
)
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


@pytest.fixture()
def db() -> Generator[Session, None, None]:
    Base.metadata.create_all(bind=engine)
    session = TestingSessionLocal()
    try:
        yield session
    finally:
        session.close()
        Base.metadata.drop_all(bind=engine)


@pytest.fixture()
def client(db: Session) -> Generator[TestClient, None, None]:
    def override_get_db() -> Generator[Session, None, None]:
        yield db

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()


@pytest.fixture()
def admin_user(db: Session) -> User:
    user = User(
        email="admin@test.com",
        full_name="Admin User",
        hashed_password=hash_password("Admin@123"),
        role=UserRole.ADMIN,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


@pytest.fixture()
def customer_user(db: Session) -> User:
    user = User(
        email="customer@test.com",
        full_name="Customer User",
        hashed_password=hash_password("Customer@123"),
        role=UserRole.CUSTOMER,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


@pytest.fixture()
def second_customer(db: Session) -> User:
    user = User(
        email="other@test.com",
        full_name="Other Customer",
        hashed_password=hash_password("Customer@123"),
        role=UserRole.CUSTOMER,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


@pytest.fixture()
def admin_headers(admin_user: User) -> dict[str, str]:
    token = create_access_token(admin_user.id, admin_user.role.value)
    return {"Authorization": f"Bearer {token}"}


@pytest.fixture()
def customer_headers(customer_user: User) -> dict[str, str]:
    token = create_access_token(customer_user.id, customer_user.role.value)
    return {"Authorization": f"Bearer {token}"}


@pytest.fixture()
def second_customer_headers(second_customer: User) -> dict[str, str]:
    token = create_access_token(second_customer.id, second_customer.role.value)
    return {"Authorization": f"Bearer {token}"}


@pytest.fixture()
def sample_service(db: Session) -> Service:
    service = Service(
        name="AC Tune-Up",
        description="Complete air conditioning inspection and cleaning.",
        category="HVAC",
        price="75.00",
        duration_minutes=60,
        is_active=True,
    )
    db.add(service)
    db.commit()
    db.refresh(service)
    return service
