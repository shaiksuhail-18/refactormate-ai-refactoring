"""Tests for anonymous workspace projects CRUD, isolation, preferences, and dashboard summary."""

from fastapi.testclient import TestClient


def test_direct_dashboard_and_project_crud_without_login(
    client: TestClient, client_headers: dict[str, str]
) -> None:
    # Starter project is auto-created on first access with zero authentication
    listed = client.get("/api/projects", headers=client_headers)
    assert listed.status_code == 200
    assert len(listed.json()) == 1
    assert listed.json()[0]["name"] == "General Snippets"

    # Also works with NO headers at all (default local workspace)
    default_dash = client.get("/api/dashboard/summary")
    assert default_dash.status_code == 200
    assert default_dash.json()["total_projects"] == 1

    # Create new project
    created = client.post(
        "/api/projects",
        headers=client_headers,
        json={
            "name": "Payment Service",
            "description": "Core checkout logic cleanup",
            "primary_language": "typescript",
        },
    )
    assert created.status_code == 201
    proj_id = created.json()["id"]

    # Update project
    updated = client.patch(
        f"/api/projects/{proj_id}",
        headers=client_headers,
        json={"name": "Checkout Engine"},
    )
    assert updated.status_code == 200
    assert updated.json()["name"] == "Checkout Engine"

    # Dashboard shows 2 projects for client_headers, still 1 for another anonymous workspace
    dash = client.get("/api/dashboard/summary", headers=client_headers)
    assert dash.status_code == 200
    assert dash.json()["total_projects"] == 2

    other_dash = client.get("/api/dashboard/summary", headers={"X-Client-Id": "other-browser-123"})
    assert other_dash.status_code == 200
    assert other_dash.json()["total_projects"] == 1

    # Delete project
    deleted = client.delete(f"/api/projects/{proj_id}", headers=client_headers)
    assert deleted.status_code == 200
    assert client.get(f"/api/projects/{proj_id}", headers=client_headers).status_code == 404


def test_anonymous_preferences_update(client: TestClient, client_headers: dict[str, str]) -> None:
    initial = client.get("/api/preferences", headers=client_headers)
    assert initial.status_code == 200
    assert initial.json()["theme_preference"] == "midnight"

    updated = client.patch(
        "/api/preferences",
        headers=client_headers,
        json={
            "theme_preference": "obsidian",
            "preferred_language": "typescript",
            "preferred_ai_provider": "gemini",
        },
    )
    assert updated.status_code == 200
    assert updated.json()["theme_preference"] == "obsidian"
    assert updated.json()["preferred_language"] == "typescript"
    assert updated.json()["preferred_ai_provider"] == "gemini"
