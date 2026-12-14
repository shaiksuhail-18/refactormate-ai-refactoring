"""Configurable multi-provider LLM client (Gemini, OpenAI-compatible, Anthropic, Ollama)."""

import json
import logging
import re
import time
from dataclasses import dataclass
from typing import Any, Optional

import httpx

from app.config import Settings

logger = logging.getLogger(__name__)


class AINotConfiguredError(Exception):
    """Raised honestly when no AI API key or enabled local model is configured."""

    def __init__(self, message: str, status_info: dict[str, Any]) -> None:
        super().__init__(message)
        self.message = message
        self.status_info = status_info


class AIProviderError(Exception):
    """Raised when an upstream LLM provider fails, times out, or returns invalid output."""

    def __init__(self, message: str, provider: str) -> None:
        super().__init__(message)
        self.message = message
        self.provider = provider


@dataclass
class ResolvedProvider:
    provider: str
    model: str


def _mask_key(secret: str) -> Optional[str]:
    clean = secret.strip()
    if not clean:
        return None
    if len(clean) <= 6:
        return "••••••"
    return f"••••{clean[-4:]}"


def get_ai_status(
    settings: Settings,
    preferred_provider: Optional[str] = None,
    preferred_model: Optional[str] = None,
) -> dict[str, Any]:
    """Return non-secret AI configuration diagnostics and setup instructions."""
    providers = [
        {
            "id": "gemini",
            "label": "Google Gemini",
            "configured": bool(settings.gemini_api_key.strip()),
            "model": settings.gemini_model,
            "masked_key": _mask_key(settings.gemini_api_key),
            "detail": (
                "Configured via GEMINI_API_KEY."
                if settings.gemini_api_key.strip()
                else "Set GEMINI_API_KEY in backend/.env to enable Gemini."
            ),
        },
        {
            "id": "openai",
            "label": "OpenAI / Compatible API",
            "configured": bool(settings.openai_api_key.strip()),
            "model": settings.openai_model,
            "masked_key": _mask_key(settings.openai_api_key),
            "detail": (
                f"Configured via OPENAI_API_KEY ({settings.openai_base_url})."
                if settings.openai_api_key.strip()
                else "Set OPENAI_API_KEY in backend/.env (supports OpenAI, Groq, OpenRouter, etc.)."
            ),
        },
        {
            "id": "anthropic",
            "label": "Anthropic Claude",
            "configured": bool(settings.anthropic_api_key.strip()),
            "model": settings.anthropic_model,
            "masked_key": _mask_key(settings.anthropic_api_key),
            "detail": (
                "Configured via ANTHROPIC_API_KEY."
                if settings.anthropic_api_key.strip()
                else "Set ANTHROPIC_API_KEY in backend/.env to enable Claude."
            ),
        },
        {
            "id": "ollama",
            "label": "Ollama (Local LLM)",
            "configured": bool(settings.ollama_enabled),
            "model": settings.ollama_model,
            "masked_key": None,
            "detail": (
                f"Enabled at {settings.ollama_base_url}."
                if settings.ollama_enabled
                else "Set OLLAMA_ENABLED=true in backend/.env when running Ollama locally."
            ),
        },
    ]

    effective_pref = (preferred_provider or settings.ai_provider or "auto").lower().strip()
    active_provider: Optional[str] = None
    active_model: Optional[str] = None

    configured_map = {p["id"]: p for p in providers if p["configured"]}
    if effective_pref != "auto":
        if effective_pref in configured_map:
            active_provider = effective_pref
            active_model = (preferred_model or "").strip() or configured_map[effective_pref]["model"]
    else:
        for candidate in ("gemini", "openai", "anthropic", "ollama"):
            if candidate in configured_map:
                active_provider = candidate
                active_model = (preferred_model or "").strip() or configured_map[candidate]["model"]
                break

    setup_instructions = [
        "1. Copy .env.example to backend/.env (never commit .env files to Git).",
        "2. Add one provider key such as GEMINI_API_KEY, OPENAI_API_KEY, or ANTHROPIC_API_KEY — or enable local Ollama with OLLAMA_ENABLED=true.",
        "3. Restart the FastAPI backend and verify connectivity in Settings -> AI Provider Configuration.",
    ]

    return {
        "configured": active_provider is not None,
        "active_provider": active_provider,
        "active_model": active_model,
        "providers": providers,
        "setup_instructions": setup_instructions,
    }


def resolve_provider(
    settings: Settings,
    preferred_provider: Optional[str] = None,
    preferred_model: Optional[str] = None,
) -> ResolvedProvider:
    """Resolve active AI provider or raise AINotConfiguredError honestly."""
    status_info = get_ai_status(settings, preferred_provider, preferred_model)
    if not status_info["configured"]:
        chosen = (preferred_provider or settings.ai_provider or "auto").lower().strip()
        if chosen != "auto":
            msg = (
                f"AI provider '{chosen}' is selected, but its API key or local endpoint is not configured "
                f"in backend environment variables."
            )
        else:
            msg = (
                "No AI provider is currently configured. Set GEMINI_API_KEY, OPENAI_API_KEY, "
                "ANTHROPIC_API_KEY, or OLLAMA_ENABLED=true in backend/.env to run real AI analysis and refactoring."
            )
        raise AINotConfiguredError(msg, status_info)

    return ResolvedProvider(
        provider=str(status_info["active_provider"]),
        model=str(status_info["active_model"]),
    )


def extract_json_object(raw_text: str) -> dict[str, Any]:
    """Parse JSON safely from an LLM response, stripping optional markdown code fences."""
    cleaned = raw_text.strip()
    fence_match = re.match(r"^```(?:json)?\s*(.*?)\s*```$", cleaned, flags=re.DOTALL | re.IGNORECASE)
    if fence_match:
        cleaned = fence_match.group(1).strip()

    try:
        parsed = json.loads(cleaned)
        if isinstance(parsed, dict):
            return parsed
    except json.JSONDecodeError:
        pass

    start = cleaned.find("{")
    end = cleaned.rfind("}")
    if start != -1 and end > start:
        try:
            parsed = json.loads(cleaned[start : end + 1])
            if isinstance(parsed, dict):
                return parsed
        except json.JSONDecodeError:
            pass

    raise ValueError("Model response did not contain a valid JSON object.")


async def invoke_llm_json(
    settings: Settings,
    system_prompt: str,
    user_prompt: str,
    preferred_provider: Optional[str] = None,
    preferred_model: Optional[str] = None,
) -> tuple[str, str, dict[str, Any]]:
    """Call configured AI provider and return (provider_name, model_name, parsed_json)."""
    resolved = resolve_provider(settings, preferred_provider, preferred_model)
    timeout = httpx.Timeout(settings.ai_timeout_seconds)

    use_env_proxy = not (
        resolved.provider == "ollama"
        and ("localhost" in settings.ollama_base_url or "127.0.0.1" in settings.ollama_base_url)
    )

    try:
        async with httpx.AsyncClient(timeout=timeout, trust_env=use_env_proxy) as client:
            if resolved.provider == "gemini":
                raw = await _call_gemini(client, settings, resolved.model, system_prompt, user_prompt)
            elif resolved.provider == "openai":
                raw = await _call_openai(client, settings, resolved.model, system_prompt, user_prompt)
            elif resolved.provider == "anthropic":
                raw = await _call_anthropic(client, settings, resolved.model, system_prompt, user_prompt)
            elif resolved.provider == "ollama":
                raw = await _call_ollama(client, settings, resolved.model, system_prompt, user_prompt)
            else:
                raise AIProviderError(f"Unsupported provider '{resolved.provider}'.", resolved.provider)
    except httpx.TimeoutException:
        raise AIProviderError(
            f"AI request to {resolved.provider} timed out after {int(settings.ai_timeout_seconds)}s.",
            resolved.provider,
        )
    except httpx.RequestError as exc:
        raise AIProviderError(
            f"Could not connect to {resolved.provider}: {type(exc).__name__}.",
            resolved.provider,
        )

    try:
        parsed = extract_json_object(raw)
    except ValueError as exc:
        logger.warning("Failed to parse JSON from %s: %s", resolved.provider, exc)
        raise AIProviderError(
            f"{resolved.provider} returned an unexpected non-JSON format. Please retry.",
            resolved.provider,
        )

    return resolved.provider, resolved.model, parsed


async def test_provider_connection(
    settings: Settings,
    preferred_provider: Optional[str] = None,
    preferred_model: Optional[str] = None,
) -> dict[str, Any]:
    """Perform a tiny live check against the configured AI provider."""
    start = time.perf_counter()
    try:
        provider, model, data = await invoke_llm_json(
            settings=settings,
            system_prompt='Return only valid JSON: {"status": "ok"}',
            user_prompt='Reply with {"status": "ok"}',
            preferred_provider=preferred_provider,
            preferred_model=preferred_model,
        )
        elapsed_ms = int((time.perf_counter() - start) * 1000)
        return {
            "success": bool(data),
            "provider": provider,
            "model": model,
            "latency_ms": elapsed_ms,
            "message": f"Connected successfully to {provider} ({model}) in {elapsed_ms} ms.",
        }
    except AINotConfiguredError as exc:
        return {
            "success": False,
            "provider": None,
            "model": None,
            "latency_ms": None,
            "message": exc.message,
        }
    except AIProviderError as exc:
        return {
            "success": False,
            "provider": exc.provider,
            "model": preferred_model,
            "latency_ms": int((time.perf_counter() - start) * 1000),
            "message": exc.message,
        }


async def _call_gemini(
    client: httpx.AsyncClient,
    settings: Settings,
    model: str,
    system_prompt: str,
    user_prompt: str,
) -> str:
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"
    headers = {
        "Content-Type": "application/json",
        "x-goog-api-key": settings.gemini_api_key.strip(),
    }
    payload = {
        "system_instruction": {"parts": [{"text": system_prompt}]},
        "contents": [{"role": "user", "parts": [{"text": user_prompt}]}],
        "generationConfig": {
            "temperature": 0.2,
            "responseMimeType": "application/json",
        },
    }
    resp = await client.post(url, headers=headers, json=payload)
    if resp.status_code >= 400:
        detail = _safe_error_message(resp)
        raise AIProviderError(f"Gemini API error ({resp.status_code}): {detail}", "gemini")
    body = resp.json()
    try:
        return body["candidates"][0]["content"]["parts"][0]["text"]
    except (KeyError, IndexError, TypeError):
        raise AIProviderError("Gemini returned an empty or blocked candidate response.", "gemini")


async def _call_openai(
    client: httpx.AsyncClient,
    settings: Settings,
    model: str,
    system_prompt: str,
    user_prompt: str,
) -> str:
    base = settings.openai_base_url.rstrip("/")
    url = f"{base}/chat/completions"
    headers = {
        "Content-Type": "application/json",
        "Authorization": f"Bearer {settings.openai_api_key.strip()}",
    }
    payload: dict[str, Any] = {
        "model": model,
        "temperature": 0.2,
        "response_format": {"type": "json_object"},
        "messages": [
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": user_prompt},
        ],
    }
    resp = await client.post(url, headers=headers, json=payload)
    if resp.status_code == 400 and "response_format" in resp.text:
        payload.pop("response_format", None)
        resp = await client.post(url, headers=headers, json=payload)

    if resp.status_code >= 400:
        detail = _safe_error_message(resp)
        raise AIProviderError(f"OpenAI API error ({resp.status_code}): {detail}", "openai")
    body = resp.json()
    try:
        return body["choices"][0]["message"]["content"]
    except (KeyError, IndexError, TypeError):
        raise AIProviderError("OpenAI returned an empty completion response.", "openai")


async def _call_anthropic(
    client: httpx.AsyncClient,
    settings: Settings,
    model: str,
    system_prompt: str,
    user_prompt: str,
) -> str:
    url = "https://api.anthropic.com/v1/messages"
    headers = {
        "Content-Type": "application/json",
        "x-api-key": settings.anthropic_api_key.strip(),
        "anthropic-version": "2023-06-01",
    }
    payload = {
        "model": model,
        "max_tokens": 4096,
        "temperature": 0.2,
        "system": system_prompt,
        "messages": [{"role": "user", "content": user_prompt}],
    }
    resp = await client.post(url, headers=headers, json=payload)
    if resp.status_code >= 400:
        detail = _safe_error_message(resp)
        raise AIProviderError(f"Anthropic API error ({resp.status_code}): {detail}", "anthropic")
    body = resp.json()
    try:
        text_blocks = [b["text"] for b in body["content"] if b.get("type") == "text"]
        return "\n".join(text_blocks)
    except (KeyError, TypeError):
        raise AIProviderError("Anthropic returned an empty message response.", "anthropic")


async def _call_ollama(
    client: httpx.AsyncClient,
    settings: Settings,
    model: str,
    system_prompt: str,
    user_prompt: str,
) -> str:
    base = settings.ollama_base_url.rstrip("/")
    url = f"{base}/api/chat"
    payload = {
        "model": model,
        "stream": False,
        "format": "json",
        "options": {"temperature": 0.2},
        "messages": [
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": user_prompt},
        ],
    }
    resp = await client.post(url, json=payload)
    if resp.status_code >= 400:
        detail = _safe_error_message(resp)
        raise AIProviderError(f"Ollama API error ({resp.status_code}): {detail}", "ollama")
    body = resp.json()
    try:
        return body["message"]["content"]
    except (KeyError, TypeError):
        raise AIProviderError("Ollama returned an empty chat response.", "ollama")


def _safe_error_message(resp: httpx.Response) -> str:
    """Extract a concise non-secret error message from an API response."""
    try:
        data = resp.json()
        if isinstance(data, dict):
            err = data.get("error")
            if isinstance(err, dict) and err.get("message"):
                return str(err["message"])[:240]
            if isinstance(err, str):
                return err[:240]
            if data.get("message"):
                return str(data["message"])[:240]
    except Exception:
        pass
    return resp.reason_phrase or "Request rejected by provider"
