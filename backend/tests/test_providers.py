"""Tests for multi-provider LLM HTTP formatting, JSON parsing, provider errors, and diff endpoint."""

import json

import httpx
import pytest
from fastapi.testclient import TestClient

from app.ai.provider import (
    AIProviderError,
    extract_json_object,
    invoke_llm_json,
    test_provider_connection as check_provider_connection,
)
from app.config import Settings


def test_extract_json_object_handles_fences_and_prose() -> None:
    fenced = '```json\n{"quality_score": 88, "summary": "Clean"}\n```'
    assert extract_json_object(fenced)["quality_score"] == 88

    wrapped = 'Here is the analysis:\n{"quality_score": 74, "summary": "Ok"}\nHope that helps!'
    assert extract_json_object(wrapped)["quality_score"] == 74

    with pytest.raises(ValueError):
        extract_json_object("no json object present")


@pytest.mark.anyio
async def test_all_provider_request_and_response_adapters(monkeypatch) -> None:
    captured_requests: list[tuple[str, dict, dict]] = []

    def handler(request: httpx.Request) -> httpx.Response:
        body = json.loads(request.content.decode("utf-8"))
        captured_requests.append((str(request.url), dict(request.headers), body))

        url = str(request.url)
        if "generativelanguage.googleapis.com" in url:
            return httpx.Response(
                200,
                json={
                    "candidates": [
                        {"content": {"parts": [{"text": '{"status": "ok", "p": "gemini"}'}]}}
                    ]
                },
            )
        if "api.openai.com" in url:
            return httpx.Response(
                200,
                json={"choices": [{"message": {"content": '{"status": "ok", "p": "openai"}'}}]},
            )
        if "api.anthropic.com" in url:
            return httpx.Response(
                200,
                json={"content": [{"type": "text", "text": '{"status": "ok", "p": "anthropic"}'}]},
            )
        if "11434/api/chat" in url:
            return httpx.Response(
                200,
                json={"message": {"content": '{"status": "ok", "p": "ollama"}'}},
            )
        return httpx.Response(404, json={"error": "unknown"})

    transport = httpx.MockTransport(handler)
    real_async_client = httpx.AsyncClient

    def patched_client(*args, **kwargs):
        kwargs["transport"] = transport
        return real_async_client(*args, **kwargs)

    monkeypatch.setattr("app.ai.provider.httpx.AsyncClient", patched_client)

    settings = Settings(
        jwt_secret_key="test-secret-key-at-least-32-chars-long",
        gemini_api_key="gem-key-1234",
        openai_api_key="oai-key-5678",
        anthropic_api_key="ant-key-9012",
        ollama_enabled=True,
    )

    for prov in ("gemini", "openai", "anthropic", "ollama"):
        used_prov, _model, parsed = await invoke_llm_json(
            settings=settings,
            system_prompt="Return JSON",
            user_prompt="Hello",
            preferred_provider=prov,
        )
        assert used_prov == prov
        assert parsed["p"] == prov

    # Verify API keys were placed in headers, not query params
    gemini_url, gemini_headers, _ = captured_requests[0]
    assert "gem-key-1234" not in gemini_url
    assert gemini_headers["x-goog-api-key"] == "gem-key-1234"

    conn = await check_provider_connection(settings, preferred_provider="gemini")
    assert conn["success"] is True
    assert conn["provider"] == "gemini"


@pytest.mark.anyio
async def test_provider_http_error_sanitized(monkeypatch) -> None:
    def error_handler(_request: httpx.Request) -> httpx.Response:
        return httpx.Response(429, json={"error": {"message": "Quota exceeded"}})

    transport = httpx.MockTransport(error_handler)
    real_async_client = httpx.AsyncClient

    def patched_client(*args, **kwargs):
        kwargs["transport"] = transport
        return real_async_client(*args, **kwargs)

    monkeypatch.setattr("app.ai.provider.httpx.AsyncClient", patched_client)

    settings = Settings(
        jwt_secret_key="test-secret-key-at-least-32-chars-long",
        openai_api_key="secret-should-not-leak",
        ai_provider="openai",
    )

    with pytest.raises(AIProviderError) as exc_info:
        await invoke_llm_json(settings, "sys", "usr")
    assert "429" in exc_info.value.message
    assert "secret-should-not-leak" not in exc_info.value.message


def test_code_diff_endpoint(client: TestClient, auth_headers: dict[str, str]) -> None:
    resp = client.post(
        "/api/code/diff",
        headers=auth_headers,
        json={
            "original_code": "a = 1\nb = 2\nc = a + b\n",
            "refactored_code": "def add(x: int, y: int) -> int:\n    return x + y\n",
        },
    )
    assert resp.status_code == 200
    data = resp.json()
    assert data["modified_lines"] == 2
    assert data["removed_lines"] == 1
    assert "--- original" in data["unified_diff"]
