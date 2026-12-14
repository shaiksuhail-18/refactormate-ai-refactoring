"""High-level AI code analysis and refactoring orchestration with static verification."""

import re
from typing import Any, Optional

from app.ai.prompts import build_analysis_prompts, build_refactor_prompts
from app.ai.provider import AIProviderError, invoke_llm_json
from app.config import Settings
from app.utils.diff_utils import compute_code_diff
from app.utils.file_validation import compute_static_metrics


def _clamp_score(value: Any, fallback: int = 70) -> int:
    try:
        num = int(round(float(value)))
        return max(0, min(100, num))
    except (TypeError, ValueError):
        return fallback


def _strip_code_fences(code: str) -> str:
    cleaned = code.strip()
    match = re.match(r"^```[a-zA-Z0-9_+-]*\s*\n(.*?)\n```$", cleaned, flags=re.DOTALL)
    if match:
        return match.group(1)
    return cleaned


def _normalize_issues(raw_items: Any) -> list[dict[str, Any]]:
    if not isinstance(raw_items, list):
        return []
    result = []
    for item in raw_items:
        if not isinstance(item, dict):
            continue
        result.append(
            {
                "title": str(item.get("title") or "Code issue"),
                "severity": str(item.get("severity") or "medium").lower(),
                "category": str(item.get("category") or "quality"),
                "line_hint": str(item.get("line_hint")) if item.get("line_hint") else None,
                "description": str(item.get("description") or ""),
                "suggestion": str(item.get("suggestion") or ""),
            }
        )
    return result


def _normalize_smells(raw_items: Any) -> list[dict[str, Any]]:
    if not isinstance(raw_items, list):
        return []
    result = []
    for item in raw_items:
        if not isinstance(item, dict):
            continue
        result.append(
            {
                "smell": str(item.get("smell") or item.get("title") or "Code smell"),
                "severity": str(item.get("severity") or "medium").lower(),
                "description": str(item.get("description") or ""),
                "suggestion": str(item.get("suggestion") or ""),
            }
        )
    return result


def _normalize_performance(raw_items: Any) -> list[dict[str, Any]]:
    if not isinstance(raw_items, list):
        return []
    result = []
    for item in raw_items:
        if not isinstance(item, dict):
            continue
        result.append(
            {
                "title": str(item.get("title") or "Performance recommendation"),
                "impact": str(item.get("impact") or "medium").lower(),
                "description": str(item.get("description") or ""),
                "recommendation": str(item.get("recommendation") or ""),
            }
        )
    return result


def _normalize_security(raw_items: Any) -> list[dict[str, Any]]:
    if not isinstance(raw_items, list):
        return []
    result = []
    for item in raw_items:
        if not isinstance(item, dict):
            continue
        result.append(
            {
                "title": str(item.get("title") or "Security observation"),
                "severity": str(item.get("severity") or "info").lower(),
                "description": str(item.get("description") or ""),
                "remediation": str(item.get("remediation") or ""),
            }
        )
    return result


def _normalize_explanations(raw_items: Any) -> list[dict[str, Any]]:
    if not isinstance(raw_items, list):
        return []
    result = []
    for item in raw_items:
        if isinstance(item, str):
            result.append({"title": "Improvement", "detail": item, "category": "structure"})
        elif isinstance(item, dict):
            result.append(
                {
                    "title": str(item.get("title") or "Modification"),
                    "detail": str(item.get("detail") or item.get("description") or ""),
                    "category": str(item.get("category") or "structure"),
                }
            )
    return result


def _normalize_string_list(raw_items: Any) -> list[str]:
    if not isinstance(raw_items, list):
        return []
    return [str(x).strip() for x in raw_items if str(x).strip()]


async def perform_code_analysis(
    code: str,
    language: str,
    settings: Settings,
    preferred_provider: Optional[str] = None,
    preferred_model: Optional[str] = None,
    focus_goals: Optional[str] = None,
) -> dict[str, Any]:
    """Run real AI code analysis combined with deterministic static metrics."""
    static_metrics = compute_static_metrics(code, language)
    system_prompt, user_prompt = build_analysis_prompts(code, language, focus_goals)

    provider, model, payload = await invoke_llm_json(
        settings=settings,
        system_prompt=system_prompt,
        user_prompt=user_prompt,
        preferred_provider=preferred_provider,
        preferred_model=preferred_model,
    )

    warnings = _normalize_string_list(payload.get("validation_warnings"))
    if static_metrics.get("syntax_checked") and static_metrics.get("syntax_valid") is False:
        warnings.insert(
            0,
            f"Python AST syntax check flagged an issue in the input code: {static_metrics.get('syntax_error')}",
        )
    disclaimer = "AI analysis provides probabilistic review; run your test suite and linters to verify runtime behavior."
    if disclaimer not in warnings:
        warnings.append(disclaimer)

    return {
        "ai_provider": provider,
        "ai_model": model,
        "quality_score": _clamp_score(payload.get("quality_score"), 65),
        "readability_score": _clamp_score(payload.get("readability_score"), 65),
        "complexity_score": _clamp_score(payload.get("complexity_score"), 65),
        "maintainability_score": _clamp_score(payload.get("maintainability_score"), 65),
        "summary": str(payload.get("summary") or "Analysis completed."),
        "detected_issues": _normalize_issues(payload.get("detected_issues")),
        "code_smells": _normalize_smells(payload.get("code_smells")),
        "performance_recommendations": _normalize_performance(payload.get("performance_recommendations")),
        "security_observations": _normalize_security(payload.get("security_observations")),
        "validation_warnings": warnings,
        "static_metrics": static_metrics,
    }


async def perform_code_refactoring(
    code: str,
    language: str,
    settings: Settings,
    preferred_provider: Optional[str] = None,
    preferred_model: Optional[str] = None,
    focus_goals: Optional[str] = None,
) -> dict[str, Any]:
    """Run real AI refactoring, verify output structure/syntax, and compute exact diff stats."""
    system_prompt, user_prompt = build_refactor_prompts(code, language, focus_goals)

    provider, model, payload = await invoke_llm_json(
        settings=settings,
        system_prompt=system_prompt,
        user_prompt=user_prompt,
        preferred_provider=preferred_provider,
        preferred_model=preferred_model,
    )

    refactored_raw = payload.get("refactored_code")
    if not isinstance(refactored_raw, str) or not refactored_raw.strip():
        raise AIProviderError(
            f"{provider} did not return refactored source code. Please try again.",
            provider,
        )

    refactored_code = _strip_code_fences(refactored_raw)
    after_metrics = compute_static_metrics(refactored_code, language)

    warnings = _normalize_string_list(payload.get("validation_warnings"))
    if after_metrics.get("syntax_checked") and after_metrics.get("syntax_valid") is False:
        warnings.insert(
            0,
            f"Python AST syntax check detected an error in generated output ({after_metrics.get('syntax_error')}). Review before using.",
        )

    disclaimer = "Refactored code was not executed on the server. Verify functional equivalence and security with tests."
    if disclaimer not in warnings:
        warnings.append(disclaimer)

    diff_stats = compute_code_diff(code, refactored_code)

    return {
        "ai_provider": provider,
        "ai_model": model,
        "refactored_code": refactored_code,
        "overall_assessment": str(payload.get("overall_assessment") or "Refactoring completed."),
        "quality_score_before": _clamp_score(payload.get("quality_score_before"), 60),
        "quality_score_after": _clamp_score(payload.get("quality_score_after"), 85),
        "detected_issues": _normalize_issues(payload.get("detected_issues")),
        "code_smells": _normalize_smells(payload.get("code_smells")),
        "performance_recommendations": _normalize_performance(payload.get("performance_recommendations")),
        "security_observations": _normalize_security(payload.get("security_observations")),
        "explanation_of_changes": _normalize_explanations(payload.get("explanation_of_changes")),
        "expected_benefits": _normalize_string_list(payload.get("expected_benefits")),
        "validation_warnings": warnings,
        "diff_stats": diff_stats,
    }
