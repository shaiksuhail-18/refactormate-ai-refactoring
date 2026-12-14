"""Tests for projects CRUD, history retrieval, and dashboard summary."""

from fastapi.testclient import TestClient


def test_project_crud_and_dashboard(client: TestClient, auth_headers: dict[str, str]) -> None:
    # Starter project is auto-created on register
    listed = client.get("/api/projects", headers=auth_headers)
    assert listed.status_code == 200
    assert len(listed.json()) == 1
    assert listed.json()[0]["name"] == "General Snippets"

    # Create new project
    created = client.post(
        "/api/projects",
        headers=auth_headers,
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
        headers=auth_headers,
        json={"name": "Checkout Engine"},
    )
    assert updated.status_code == 200
    assert updated.json()["name"] == "Checkout Engine"

    # Dashboard shows 2 projects
    dash = client.get("/api/dashboard/summary", headers=auth_headers)
    assert dash.status_code == 200
    assert dash.json()["total_projects"] == 2

    # Delete project
    deleted = client.delete(f"/api/projects/{proj_id}", headers=auth_headers)
    assert deleted.status_code == 200
    assert client.get(f"/api/projects/{proj_id}", headers=auth_headers).status_code == 404
