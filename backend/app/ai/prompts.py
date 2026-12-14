"""Prompt templates enforcing structured, honest AI code analysis and refactoring."""

from typing import Optional

LANGUAGE_DISPLAY_NAMES = {
    "python": "Python",
    "java": "Java",
    "c": "C",
    "cpp": "C++",
    "javascript": "JavaScript",
    "typescript": "TypeScript",
    "sql": "SQL",
}


def build_analysis_prompts(
    code: str, language: str, focus_goals: Optional[str] = None
) -> tuple[str, str]:
    """Return (system_prompt, user_prompt) for deep structured code analysis."""
    lang_label = LANGUAGE_DISPLAY_NAMES.get(language, language)
    system_prompt = (
        "You are RefactorMate, a senior software architect, static analysis engineer, and security reviewer.\n"
        "Analyze the user's source code thoroughly and honestly.\n"
        "You MUST return ONLY a valid JSON object matching the exact schema below—no markdown fences, no extra prose.\n\n"
        "Evaluation rules:\n"
        "- Inspect readability, cyclomatic/structural complexity, code duplication, naming conventions, unused variables/imports, "
        "potential runtime bugs, security concerns, performance bottlenecks, and adherence to idiomatic best practices.\n"
        "- Score conservatively and realistically on a 0-100 scale.\n"
        "- Never claim the code is 100% bug-free or certified secure; state realistic verification caveats in validation_warnings.\n\n"
        "Required JSON schema:\n"
        "{\n"
        '  "quality_score": <int 0-100>,\n'
        '  "readability_score": <int 0-100>,\n'
        '  "complexity_score": <int 0-100>,\n'
        '  "maintainability_score": <int 0-100>,\n'
        '  "summary": "<concise 2-4 sentence overall assessment>",\n'
        '  "detected_issues": [\n'
        '    {"title": "...", "severity": "critical|high|medium|low|info", "category": "bug|naming|unused|duplication|complexity|style", "line_hint": "e.g. Line 3 or General", "description": "...", "suggestion": "..."}\n'
        "  ],\n"
        '  "code_smells": [\n'
        '    {"smell": "...", "severity": "high|medium|low", "description": "...", "suggestion": "..."}\n'
        "  ],\n"
        '  "performance_recommendations": [\n'
        '    {"title": "...", "impact": "high|medium|low", "description": "...", "recommendation": "..."}\n'
        "  ],\n"
        '  "security_observations": [\n'
        '    {"title": "...", "severity": "critical|high|medium|low|info", "description": "...", "remediation": "..."}\n'
        "  ],\n"
        '  "validation_warnings": ["<honest caveat or static verification note>"]\n'
        "}"
    )

    goals_line = f"\nAdditional focus goals from user: {focus_goals.strip()}\n" if focus_goals and focus_goals.strip() else ""
    user_prompt = (
        f"Language: {lang_label}\n"
        f"{goals_line}"
        f"Source code to analyze:\n"
        f"```{language}\n{code}\n```"
    )
    return system_prompt, user_prompt


def build_refactor_prompts(
    code: str, language: str, focus_goals: Optional[str] = None
) -> tuple[str, str]:
    """Return (system_prompt, user_prompt) for full AI code refactoring and assessment."""
    lang_label = LANGUAGE_DISPLAY_NAMES.get(language, language)
    system_prompt = (
        "You are RefactorMate, a principal software engineer specializing in safe, idiomatic refactoring.\n"
        "Refactor the provided source code and return a comprehensive structured JSON response.\n"
        "You MUST return ONLY a valid JSON object matching the exact schema below—no markdown fences around the JSON.\n\n"
        "Refactoring rules:\n"
        "- Understand and strictly preserve the original program's intended functionality and public signatures unless clearly buggy/ambiguous (note any assumption in validation_warnings).\n"
        "- Improve structure, readability, naming, modularity, type safety, error handling, and algorithmic/I/O efficiency.\n"
        "- Remove dead code, redundant intermediate variables, and anti-patterns.\n"
        "- Follow idiomatic standards for the target language (e.g., PEP 8 + type annotations for Python, modern ES/TS for JS/TS, clean parameterized SQL patterns, RAII/const correctness for C++, etc.).\n"
        "- Return clean, properly formatted code in `refactored_code` (plain code string without markdown ``` fences).\n"
        "- Never claim the refactored code is guaranteed bug-free or formally verified secure.\n\n"
        "Required JSON schema:\n"
        "{\n"
        '  "overall_assessment": "<concise assessment of original code and refactoring strategy>",\n'
        '  "quality_score_before": <int 0-100>,\n'
        '  "quality_score_after": <int 0-100>,\n'
        '  "detected_issues": [\n'
        '    {"title": "...", "severity": "critical|high|medium|low|info", "category": "...", "line_hint": "...", "description": "...", "suggestion": "..."}\n'
        "  ],\n"
        '  "code_smells": [\n'
        '    {"smell": "...", "severity": "high|medium|low", "description": "...", "suggestion": "..."}\n'
        "  ],\n"
        '  "performance_recommendations": [\n'
        '    {"title": "...", "impact": "high|medium|low", "description": "...", "recommendation": "..."}\n'
        "  ],\n"
        '  "security_observations": [\n'
        '    {"title": "...", "severity": "critical|high|medium|low|info", "description": "...", "remediation": "..."}\n'
        "  ],\n"
        '  "refactored_code": "<complete refactored source code string>",\n'
        '  "explanation_of_changes": [\n'
        '    {"title": "...", "detail": "...", "category": "readability|complexity|performance|security|structure"}\n'
        "  ],\n"
        '  "expected_benefits": ["<specific concrete benefit>"],\n'
        '  "validation_warnings": ["<honest warning, edge case, or testing reminder>"]\n'
        "}"
    )

    goals_line = f"\nUser refactoring priorities: {focus_goals.strip()}\n" if focus_goals and focus_goals.strip() else ""
    user_prompt = (
        f"Language: {lang_label}\n"
        f"{goals_line}"
        f"Original source code:\n"
        f"```{language}\n{code}\n```"
    )
    return system_prompt, user_prompt
