from datetime import UTC, datetime, timedelta

from fastapi.testclient import TestClient

from app.models import Service


def test_admin_booking_status_transitions_and_users(
    client: TestClient,
    admin_headers: dict[str, str],
    customer_headers: dict[str, str],
    sample_service: Service,
) -> None:
    create_res = client.post(
        "/api/v1/bookings",
        headers=customer_headers,
        json={"service_id": sample_service.id, "scheduled_at": (datetime.now(UTC) + timedelta(days=1)).isoformat()},
    )
    booking_id = create_res.json()["id"]

    invalid = client.patch(
        f"/api/v1/admin/bookings/{booking_id}/status",
        headers=admin_headers,
        json={"status": "COMPLETED"},
    )
    assert invalid.status_code == 409

    for next_status in ("CONFIRMED", "IN_PROGRESS", "COMPLETED"):
        step = client.patch(
            f"/api/v1/admin/bookings/{booking_id}/status",
            headers=admin_headers,
            json={"status": next_status},
        )
        assert step.status_code == 200
        assert step.json()["status"] == next_status

    reopen = client.patch(
        f"/api/v1/admin/bookings/{booking_id}/status",
        headers=admin_headers,
        json={"status": "PENDING"},
    )
    assert reopen.status_code == 409

    all_bookings = client.get("/api/v1/admin/bookings?status=COMPLETED", headers=admin_headers)
    assert all_bookings.status_code == 200
    assert all_bookings.json()["total"] == 1

    users_res = client.get("/api/v1/users", headers=admin_headers)
    assert users_res.status_code == 200
    assert users_res.json()["total"] >= 2

    cust_users = client.get("/api/v1/users", headers=customer_headers)
    assert cust_users.status_code == 403

    stats = client.get("/api/v1/admin/stats", headers=admin_headers)
    assert stats.status_code == 200
    assert stats.json()["completed_bookings"] == 1
    assert float(stats.json()["total_revenue"]) == 75.0
