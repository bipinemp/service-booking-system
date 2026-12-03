from fastapi.testclient import TestClient

from app.models import Service


def test_admin_service_crud_and_customer_rbac(
    client: TestClient,
    admin_headers: dict[str, str],
    customer_headers: dict[str, str],
) -> None:
    forbidden = client.post(
        "/api/v1/services",
        headers=customer_headers,
        json={
            "name": "Unauthorized Service",
            "description": "Should not be created by customer.",
            "category": "Test",
            "price": 50,
            "duration_minutes": 30,
        },
    )
    assert forbidden.status_code == 403

    created = client.post(
        "/api/v1/services",
        headers=admin_headers,
        json={
            "name": "Deep House Cleaning",
            "description": "Full apartment cleaning with eco-friendly supplies.",
            "category": "Cleaning",
            "price": 120,
            "duration_minutes": 120,
        },
    )
    assert created.status_code == 201
    service_id = created.json()["id"]

    updated = client.patch(
        f"/api/v1/services/{service_id}",
        headers=admin_headers,
        json={"price": 135},
    )
    assert updated.status_code == 200
    assert float(updated.json()["price"]) == 135.0

    listed = client.get("/api/v1/services?search=Cleaning&category=Cleaning")
    assert listed.status_code == 200
    assert listed.json()["total"] == 1

    deleted = client.delete(f"/api/v1/services/{service_id}", headers=admin_headers)
    assert deleted.status_code == 200
    assert deleted.json()["deactivated"] is False


def test_get_service_not_found(client: TestClient, sample_service: Service) -> None:
    ok = client.get(f"/api/v1/services/{sample_service.id}")
    assert ok.status_code == 200

    missing = client.get("/api/v1/services/99999")
    assert missing.status_code == 404
