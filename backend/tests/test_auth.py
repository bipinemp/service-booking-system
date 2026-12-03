from fastapi.testclient import TestClient


def test_register_and_login_flow(client: TestClient) -> None:
    res = client.post(
        "/api/v1/auth/register",
        json={"email": "new@example.com", "full_name": "New User", "password": "Password123"},
    )
    assert res.status_code == 201
    data = res.json()
    assert data["user"]["email"] == "new@example.com"
    assert data["user"]["role"] == "customer"
    assert "access_token" in data

    dup = client.post(
        "/api/v1/auth/register",
        json={"email": "new@example.com", "full_name": "New User", "password": "Password123"},
    )
    assert dup.status_code == 409

    login_res = client.post(
        "/api/v1/auth/login",
        json={"email": "new@example.com", "password": "Password123"},
    )
    assert login_res.status_code == 200
    token = login_res.json()["access_token"]

    me_res = client.get("/api/v1/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert me_res.status_code == 200
    assert me_res.json()["full_name"] == "New User"


def test_login_invalid_credentials_and_protected_route(client: TestClient) -> None:
    res = client.post("/api/v1/auth/login", json={"email": "nobody@example.com", "password": "wrong"})
    assert res.status_code == 401

    me_res = client.get("/api/v1/auth/me")
    assert me_res.status_code == 401

    bad_res = client.get("/api/v1/auth/me", headers={"Authorization": "Bearer invalid.token.here"})
    assert bad_res.status_code == 401
