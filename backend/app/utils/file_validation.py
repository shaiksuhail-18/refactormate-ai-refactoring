"""Secure source file upload validation and non-executing static code metrics."""

import ast
import os
import re
from pathlib import Path
from typing import Any

from fastapi import HTTPException, UploadFile, status

EXTENSION_TO_LANGUAGE: dict[str, str] = {
    ".py": "python",
    ".java": "java",
    ".c": "c",
    ".h": "c",
    ".cpp": "cpp",
    ".cc": "cpp",
    ".cxx": "cpp",
    ".hpp": "cpp",
    ".js": "javascript",
    ".jsx": "javascript",
    ".mjs": "javascript",
    ".ts": "typescript",
    ".tsx": "typescript",
    ".sql": "sql",
    ".txt": "python",
}

ALLOWED_EXTENSIONS = frozenset(EXTENSION_TO_LANGUAGE.keys())


def sanitize_filename(raw_name: str | None) -> str:
    """Normalize an uploaded filename and strip any directory traversal segments."""
    base = Path(raw_name or "snippet.txt").name
    cleaned = re.sub(r"[^A-Za-z0-9._-]", "_", base).strip("._")
    if not cleaned:
        return "snippet.txt"
    return cleaned[:160]


async def validate_and_read_code_file(
    upload: UploadFile, max_bytes: int
) -> tuple[str, str, str, int]:
    """Validate uploaded file extension, size, and UTF-8 text content without executing anything."""
    safe_name = sanitize_filename(upload.filename)
    _, ext = os.path.splitext(safe_name.lower())
    if ext not in ALLOWED_EXTENSIONS:
        allowed_str = ", ".join(sorted(ALLOWED_EXTENSIONS))
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Unsupported file extension '{ext or '(none)'}'. Allowed: {allowed_str}.",
        )

    raw_bytes = await upload.read(max_bytes + 1)
    if len(raw_bytes) == 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Uploaded file is empty.",
        )
    if len(raw_bytes) > max_bytes:
        raise HTTPException(
            status_code=status.HTTP_413_CONTENT_TOO_LARGE,
            detail=f"File exceeds the maximum allowed size of {max_bytes // 1024} KB.",
        )
    if b"\x00" in raw_bytes:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Binary files are not permitted. Upload a plain-text source code file.",
        )

    try:
        text = raw_bytes.decode("utf-8")
    except UnicodeDecodeError:
        try:
            text = raw_bytes.decode("utf-8-sig")
        except UnicodeDecodeError:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="File must be valid UTF-8 encoded source code.",
            )

    if not text.strip():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Uploaded file contains only whitespace.",
        )

    detected_language = EXTENSION_TO_LANGUAGE.get(ext, "python")
    return safe_name, detected_language, text, len(raw_bytes)


def compute_static_metrics(code: str, language: str) -> dict[str, Any]:
    """Compute safe, deterministic metrics and Python AST syntax check (never executes code)."""
    lines = code.splitlines()
    non_empty = [line for line in lines if line.strip()]
    max_line_len = max((len(line) for line in lines), default=0)

    metrics: dict[str, Any] = {
        "total_lines": len(lines),
        "non_empty_lines": len(non_empty),
        "blank_lines": len(lines) - len(non_empty),
        "character_count": len(code),
        "max_line_length": max_line_len,
        "syntax_checked": False,
        "syntax_valid": None,
        "syntax_error": None,
    }

    if language == "python":
        metrics["syntax_checked"] = True
        try:
            ast.parse(code)
            metrics["syntax_valid"] = True
        except SyntaxError as exc:
            metrics["syntax_valid"] = False
            metrics["syntax_error"] = f"Line {exc.lineno or '?'}: {exc.msg}"

    return metrics
