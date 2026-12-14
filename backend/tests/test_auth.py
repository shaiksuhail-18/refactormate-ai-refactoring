"""Tests for registration, login, JWT validation, logout revocation, and profile updates."""

from fastapi.testclient import TestClient


def test_register_login_me_and_logout_flow(client: TestClient) -> None:
    reg = client.post(
        "/api/auth/register",
        json={
            "email": "alice@example.com",
            "username": "alice_dev",
            "full_name": "Alice Developer",
            "password": "StrongPass1",
        },
    )
    assert reg.status_code == 201
    data = reg.json()
    assert data["user"]["email"] == "alice@example.com"
    assert data["user"]["username"] == "alice_dev"
    token = data["access_token"]

    # Protected /me works with valid token
    me = client.get("/api/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert me.status_code == 200
    assert me.json()["full_name"] == "Alice Developer"

    # Duplicate email returns 409
    dup = client.post(
        "/api/auth/register",
        json={
            "email": "alice@example.com",
            "username": "alice2",
            "full_name": "Alice Two",
            "password": "StrongPass1",
        },
    )
    assert dup.status_code == 409

    # Logout revokes the token server-side
    logout = client.post("/api/auth/logout", headers={"Authorization": f"Bearer {token}"})
    assert logout.status_code == 200

    me_after_logout = client.get("/api/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert me_after_logout.status_code == 401

    # Login with username works
    login = client.post(
        "/api/auth/login",
        json={"identifier": "alice_dev", "password": "StrongPass1"},
    )
    assert login.status_code == 200
    new_token = login.json()["access_token"]
    assert new_token != token


def test_weak_password_and_protected_route_enforcement(client: TestClient) -> None:
    weak = client.post(
        "/api/auth/register",
        json={
            "email": "bob@example.com",
            "username": "bob_dev",
            "full_name": "Bob Builder",
            "password": "onlyletters",
        },
    )
    assert weak.status_code == 422

    unauth_dash = client.get("/api/dashboard/summary")
    assert unauth_dash.status_code == 401


def test_account_profile_and_preferences_update(client: TestClient, auth_headers: dict[str, str]) -> None:
    res = client.patch(
        "/api/account/profile",
        headers=auth_headers,
        json={"full_name": "Senior Dev", "role_title": "Staff Architect", "bio": "Clean code advocate"},
    )
    assert res.status_code == 200
    assert res.json()["role_title"] == "Staff Architect"

    prefs = client.patch(
        "/api/account/preferences",
        headers=auth_headers,
        json={"theme_preference": "obsidian", "preferred_language": "typescript", "preferred_ai_provider": "gemini"},
    )
    assert prefs.status_code == 200
    assert prefs.json()["theme_preference"] == "obsidian"
    assert prefs.json()["preferred_language"] == "typescript"
