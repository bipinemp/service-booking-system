from datetime import UTC, datetime, timedelta

from fastapi.testclient import TestClient

from app.models import Service


def _future_iso(days: int = 2) -> str:
    return (datetime.now(UTC) + timedelta(days=days)).isoformat()


def test_create_list_and_cancel_booking(
    client: TestClient,
    customer_headers: dict[str, str],
    second_customer_headers: dict[str, str],
    sample_service: Service,
) -> None:
    past_res = client.post(
        "/api/v1/bookings",
        headers=customer_headers,
        json={"service_id": sample_service.id, "scheduled_at": (datetime.now(UTC) - timedelta(days=1)).isoformat()},
    )
    assert past_res.status_code == 400

    res = client.post(
        "/api/v1/bookings",
        headers=customer_headers,
        json={"service_id": sample_service.id, "scheduled_at": _future_iso(), "notes": "Gate code 1234"},
    )
    assert res.status_code == 201
    booking = res.json()
    assert booking["status"] == "PENDING"
    assert float(booking["total_price"]) == 75.0

    forbidden = client.get(f"/api/v1/bookings/{booking['id']}", headers=second_customer_headers)
    assert forbidden.status_code == 403

    my_list = client.get("/api/v1/bookings", headers=customer_headers)
    assert my_list.status_code == 200
    assert my_list.json()["total"] == 1

    cancelled = client.post(f"/api/v1/bookings/{booking['id']}/cancel", headers=customer_headers)
    assert cancelled.status_code == 200
    assert cancelled.json()["status"] == "CANCELLED"

    double_cancel = client.post(f"/api/v1/bookings/{booking['id']}/cancel", headers=customer_headers)
    assert double_cancel.status_code == 409
