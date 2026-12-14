"""Tests for AI integration, honest unconfigured errors, file upload validation, diffing, and rate limiting."""

from fastapi.testclient import TestClient

from app.config import Settings
from app.routes import refactor as refactor_route


def test_health_and_unconfigured_ai_status(client: TestClient, auth_headers: dict[str, str]) -> None:
    health = client.get("/api/health")
    assert health.status_code == 200
    assert health.json()["status"] == "ok"

    ai_status = client.get("/api/ai/status", headers=auth_headers)
    assert ai_status.status_code == 200
    assert ai_status.json()["configured"] is False

    # Calling analyze without API key MUST return honest 503 AI_NOT_CONFIGURED (never fake data)
    res = client.post(
        "/api/code/analyze",
        headers=auth_headers,
        json={"code": "def f(a,b):\n    c = a + b\n    return c", "language": "python"},
    )
    assert res.status_code == 503
    assert res.json()["detail"]["code"] == "AI_NOT_CONFIGURED"


def test_masked_keys_never_expose_secret(client: TestClient, test_settings: Settings) -> None:
    test_settings.gemini_api_key = "AIzaSySuperSecretValue9876"
    status_resp = client.get("/api/ai/status")
    assert status_resp.status_code == 200
    body_text = status_resp.text
    assert "SuperSecretValue" not in body_text
    gemini_entry = next(p for p in status_resp.json()["providers"] if p["id"] == "gemini")
    assert gemini_entry["configured"] is True
    assert gemini_entry["masked_key"] == "••••9876"


def test_analyze_refactor_history_and_diff_pipeline(
    client: TestClient, auth_headers: dict[str, str], monkeypatch
) -> None:
    async def fake_invoke_json(settings, system_prompt, user_prompt, preferred_provider=None, preferred_model=None):
        if "Refactor the provided source code" in system_prompt:
            return (
                "gemini",
                "gemini-2.5-flash",
                {
                    "overall_assessment": "Simple arithmetic helper lacks descriptive names and type hints.",
                    "quality_score_before": 52,
                    "quality_score_after": 92,
                    "detected_issues": [
                        {
                            "title": "Non-descriptive identifier names",
                            "severity": "medium",
                            "category": "naming",
                            "line_hint": "Line 1",
                            "description": "Function `f` and params `a`, `b` obscure intent.",
                            "suggestion": "Use descriptive names and type annotations.",
                        }
                    ],
                    "code_smells": [
                        {
                            "smell": "Unnecessary temporary variable",
                            "severity": "low",
                            "description": "Variable `c` is returned immediately.",
                            "suggestion": "Return expression directly.",
                        }
                    ],
                    "performance_recommendations": [],
                    "security_observations": [],
                    "refactored_code": "def add_numbers(num1: float, num2: float) -> float:\n    return num1 + num2\n",
                    "explanation_of_changes": [
                        {
                            "title": "Descriptive naming and type annotations",
                            "detail": "Renamed `f(a, b)` to `add_numbers(num1, num2)` with explicit float hints.",
                            "category": "readability",
                        },
                        {
                            "title": "Removed redundant variable",
                            "detail": "Returned `num1 + num2` directly instead of storing `c`.",
                            "category": "complexity",
                        },
                    ],
                    "expected_benefits": ["Clearer API signature", "Better static type checking"],
                    "validation_warnings": ["Verify callers use compatible numeric types."],
                },
            )
        return (
            "gemini",
            "gemini-2.5-flash",
            {
                "quality_score": 52,
                "readability_score": 48,
                "complexity_score": 85,
                "maintainability_score": 55,
                "summary": "Compact function with unclear naming and an unnecessary temporary variable.",
                "detected_issues": [
                    {
                        "title": "Cryptic function name",
                        "severity": "medium",
                        "category": "naming",
                        "line_hint": "Line 1",
                        "description": "`f` does not communicate intent.",
                        "suggestion": "Rename to `add_numbers`.",
                    }
                ],
                "code_smells": [],
                "performance_recommendations": [],
                "security_observations": [],
                "validation_warnings": [],
            },
        )

    monkeypatch.setattr("app.ai.service.invoke_llm_json", fake_invoke_json)

    original = "def f(a,b):\n    c = a + b\n    return c\n"
    analyzed = client.post(
        "/api/code/analyze",
        headers=auth_headers,
        json={"code": original, "language": "python", "title": "Add helper"},
    )
    assert analyzed.status_code == 200
    a_data = analyzed.json()
    session_id = a_data["id"]
    assert a_data["latest_analysis"]["quality_score"] == 52
    assert a_data["latest_analysis"]["static_metrics"]["syntax_valid"] is True

    refactored = client.post(
        "/api/code/refactor",
        headers=auth_headers,
        json={
            "code": original,
            "language": "python",
            "session_id": session_id,
            "title": "Add helper",
        },
    )
    assert refactored.status_code == 200
    r_data = refactored.json()
    assert r_data["id"] == session_id
    assert r_data["status"] == "refactored"
    assert "def add_numbers" in r_data["latest_refactoring"]["refactored_code"]
    assert r_data["latest_refactoring"]["diff_stats"]["modified_lines"] >= 1

    # Search history
    hist = client.get("/api/history?q=Add%20helper&language=python", headers=auth_headers)
    assert hist.status_code == 200
    assert len(hist.json()) == 1
    assert hist.json()[0]["quality_score_after"] == 92

    # Dashboard reflects real stored analysis + refactoring
    dash = client.get("/api/dashboard/summary", headers=auth_headers)
    assert dash.status_code == 200
    assert dash.json()["total_analyses"] == 1
    assert dash.json()["total_refactorings"] == 1
    assert dash.json()["average_quality_after"] == 92.0

    # Delete history item
    del_resp = client.delete(f"/api/history/{session_id}", headers=auth_headers)
    assert del_resp.status_code == 200
    assert client.get(f"/api/history/{session_id}", headers=auth_headers).status_code == 404


def test_file_upload_validation_and_security(client: TestClient, auth_headers: dict[str, str]) -> None:
    # Valid Python upload with path traversal in filename
    ok = client.post(
        "/api/code/upload",
        headers=auth_headers,
        files={"file": ("../../sample.py", b"def greet(name: str) -> str:\n    return f'Hi {name}'\n", "text/plain")},
    )
    assert ok.status_code == 200
    assert ok.json()["filename"] == "sample.py"
    assert ok.json()["detected_language"] == "python"

    # Disallowed extension
    bad_ext = client.post(
        "/api/code/upload",
        headers=auth_headers,
        files={"file": ("malware.exe", b"MZ...", "application/octet-stream")},
    )
    assert bad_ext.status_code == 400

    # Binary null bytes inside .py
    null_bytes = client.post(
        "/api/code/upload",
        headers=auth_headers,
        files={"file": ("bad.py", b"print('hi')\x00\x01", "text/plain")},
    )
    assert null_bytes.status_code == 400

    # Oversized file (> 4096 bytes in test_settings)
    oversized = client.post(
        "/api/code/upload",
        headers=auth_headers,
        files={"file": ("big.py", b"x = 1\n" * 1000, "text/plain")},
    )
    assert oversized.status_code == 413


def test_rate_limiting_returns_429(client: TestClient, auth_headers: dict[str, str], test_settings: Settings) -> None:
    test_settings.ai_rate_limit_per_minute = 2
    for _ in range(2):
        r = client.post(
            "/api/code/analyze",
            headers=auth_headers,
            json={"code": "x = 1", "language": "python"},
        )
        assert r.status_code == 503
    third = client.post(
        "/api/code/analyze",
        headers=auth_headers,
        json={"code": "x = 1", "language": "python"},
    )
    assert third.status_code == 429
    assert "Retry-After" in third.headers
