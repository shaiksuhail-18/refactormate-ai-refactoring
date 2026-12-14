"""Structured line-by-line code diff calculation using Python difflib."""

import difflib
from typing import Any


def compute_code_diff(original_code: str, refactored_code: str) -> dict[str, Any]:
    """Compute unified diff, line change counts, and line-level diff markers."""
    orig_lines = original_code.splitlines()
    ref_lines = refactored_code.splitlines()

    matcher = difflib.SequenceMatcher(None, orig_lines, ref_lines)
    added_lines = 0
    removed_lines = 0
    modified_lines = 0
    unchanged_lines = 0
    structured_lines: list[dict[str, Any]] = []

    for tag, i1, i2, j1, j2 in matcher.get_opcodes():
        if tag == "equal":
            count = i2 - i1
            unchanged_lines += count
            for offset in range(count):
                structured_lines.append(
                    {
                        "type": "context",
                        "old_line": i1 + offset + 1,
                        "new_line": j1 + offset + 1,
                        "content": orig_lines[i1 + offset],
                    }
                )
        elif tag == "insert":
            count = j2 - j1
            added_lines += count
            for offset in range(count):
                structured_lines.append(
                    {
                        "type": "added",
                        "old_line": None,
                        "new_line": j1 + offset + 1,
                        "content": ref_lines[j1 + offset],
                    }
                )
        elif tag == "delete":
            count = i2 - i1
            removed_lines += count
            for offset in range(count):
                structured_lines.append(
                    {
                        "type": "removed",
                        "old_line": i1 + offset + 1,
                        "new_line": None,
                        "content": orig_lines[i1 + offset],
                    }
                )
        elif tag == "replace":
            old_len = i2 - i1
            new_len = j2 - j1
            paired = min(old_len, new_len)
            modified_lines += paired
            if new_len > old_len:
                added_lines += new_len - old_len
            elif old_len > new_len:
                removed_lines += old_len - new_len

            for offset in range(old_len):
                structured_lines.append(
                    {
                        "type": "removed",
                        "old_line": i1 + offset + 1,
                        "new_line": None,
                        "content": orig_lines[i1 + offset],
                    }
                )
            for offset in range(new_len):
                structured_lines.append(
                    {
                        "type": "added",
                        "old_line": None,
                        "new_line": j1 + offset + 1,
                        "content": ref_lines[j1 + offset],
                    }
                )

    unified = "\n".join(
        difflib.unified_diff(
            orig_lines,
            ref_lines,
            fromfile="original",
            tofile="refactored",
            lineterm="",
        )
    )

    return {
        "added_lines": added_lines,
        "removed_lines": removed_lines,
        "modified_lines": modified_lines,
        "unchanged_lines": unchanged_lines,
        "total_original_lines": len(orig_lines),
        "total_refactored_lines": len(ref_lines),
        "unified_diff": unified,
        "lines": structured_lines,
    }
