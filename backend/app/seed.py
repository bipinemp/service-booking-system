from decimal import Decimal

from sqlalchemy import select

from app.core.db import SessionLocal
from app.core.security import hash_password
from app.models import Service, User, UserRole

SAMPLE_SERVICES = [
    {
        "name": "Home Deep Cleaning",
        "description": "Thorough top-to-bottom cleaning for apartments and houses including kitchen and bathrooms.",
        "category": "Cleaning",
        "price": Decimal("85.00"),
        "duration_minutes": 120,
    },
    {
        "name": "AC Maintenance & Tune-Up",
        "description": "Filter cleaning, coil inspection, refrigerant check, and cooling efficiency diagnostics.",
        "category": "HVAC",
        "price": Decimal("65.00"),
        "duration_minutes": 60,
    },
    {
        "name": "Plumbing Leak Repair",
        "description": "Inspection and repair for dripping faucets, pipe joints, and under-sink leaks.",
        "category": "Plumbing",
        "price": Decimal("75.00"),
        "duration_minutes": 90,
    },
    {
        "name": "Electrical Safety Inspection",
        "description": "Full breaker panel check, outlet testing, and grounding verification by a licensed technician.",
        "category": "Electrical",
        "price": Decimal("95.00"),
        "duration_minutes": 75,
    },
    {
        "name": "Laptop & Workstation Setup",
        "description": "OS optimization, backup configuration, peripheral setup, and network troubleshooting.",
        "category": "IT Support",
        "price": Decimal("55.00"),
        "duration_minutes": 60,
    },
    {
        "name": "Lawn Care & Trimming",
        "description": "Mowing, edging, weed control, and garden debris cleanup for residential yards.",
        "category": "Landscaping",
        "price": Decimal("60.00"),
        "duration_minutes": 90,
    },
]


def seed() -> None:
    db = SessionLocal()
    try:
        admin = db.scalar(select(User).where(User.email == "admin@example.com"))
        if not admin:
            db.add(
                User(
                    email="admin@example.com",
                    full_name="Platform Admin",
                    hashed_password=hash_password("Admin@123"),
                    role=UserRole.ADMIN,
                )
            )

        customer = db.scalar(select(User).where(User.email == "customer@example.com"))
        if not customer:
            db.add(
                User(
                    email="customer@example.com",
                    full_name="Demo Customer",
                    hashed_password=hash_password("Customer@123"),
                    role=UserRole.CUSTOMER,
                )
            )

        for item in SAMPLE_SERVICES:
            exists = db.scalar(select(Service).where(Service.name == item["name"]))
            if not exists:
                db.add(Service(**item))

        db.commit()
    finally:
        db.close()


if __name__ == "__main__":
    seed()
    print("Database seeded successfully.")
