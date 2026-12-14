"""Pydantic request and response schemas with strict input validation."""

import re
from datetime import datetime
from typing import Any, Literal, Optional

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator

SupportedLanguage = Literal[
    "python",
    "java",
    "c",
    "cpp",
    "javascript",
    "typescript",
    "sql",
]
ThemePreference = Literal["midnight", "obsidian", "deep-navy"]
ProviderPreference = Literal["auto", "gemini", "openai", "anthropic", "ollama"]
SeverityLevel = Literal["critical", "high", "medium", "low", "info"]


# ---------------- Auth & User ----------------


class UserRegisterRequest(BaseModel):
    email: EmailStr
    username: str = Field(min_length=3, max_length=32)
    full_name: str = Field(min_length=2, max_length=100)
    password: str = Field(min_length=8, max_length=128)

    @field_validator("username")
    @classmethod
    def validate_username(cls, v: str) -> str:
        cleaned = v.strip()
        if not re.match(r"^[a-zA-Z0-9_-]{3,32}$", cleaned):
            raise ValueError("Username may only contain letters, numbers, underscores, and hyphens.")
        return cleaned

    @field_validator("password")
    @classmethod
    def validate_password(cls, v: str) -> str:
        if not re.search(r"[A-Za-z]", v) or not re.search(r"\d", v):
            raise ValueError("Password must contain at least one letter and one number.")
        return v


class UserLoginRequest(BaseModel):
    identifier: str = Field(min_length=3, max_length=255, description="Email or username")
    password: str = Field(min_length=1, max_length=128)


class UserProfileUpdate(BaseModel):
    full_name: Optional[str] = Field(default=None, min_length=2, max_length=100)
    role_title: Optional[str] = Field(default=None, min_length=2, max_length=100)
    bio: Optional[str] = Field(default=None, max_length=1000)


class UserSettingsUpdate(BaseModel):
    theme_preference: Optional[ThemePreference] = None
    preferred_language: Optional[SupportedLanguage] = None
    preferred_ai_provider: Optional[ProviderPreference] = None
    preferred_ai_model: Optional[str] = Field(default=None, max_length=120)


class PasswordChangeRequest(BaseModel):
    current_password: str = Field(min_length=1, max_length=128)
    new_password: str = Field(min_length=8, max_length=128)

    @field_validator("new_password")
    @classmethod
    def validate_new_password(cls, v: str) -> str:
        if not re.search(r"[A-Za-z]", v) or not re.search(r"\d", v):
            raise ValueError("Password must contain at least one letter and one number.")
        return v


class UserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    email: EmailStr
    username: str
    full_name: str
    role_title: str
    bio: str
    theme_preference: str
    preferred_language: str
    preferred_ai_provider: str
    preferred_ai_model: Optional[str] = None
    created_at: datetime


class AuthTokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    expires_in_minutes: int
    user: UserResponse


# ---------------- Projects ----------------


class ProjectCreateRequest(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    description: str = Field(default="", max_length=1000)
    primary_language: SupportedLanguage = "python"


class ProjectUpdateRequest(BaseModel):
    name: Optional[str] = Field(default=None, min_length=2, max_length=120)
    description: Optional[str] = Field(default=None, max_length=1000)
    primary_language: Optional[SupportedLanguage] = None


class ProjectResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    description: str
    primary_language: str
    session_count: int = 0
    latest_quality_score: Optional[int] = None
    created_at: datetime
    updated_at: datetime


# ---------------- Code Analysis & Refactoring ----------------


class CodeActionRequest(BaseModel):
    code: str = Field(min_length=1, max_length=150000)
    language: SupportedLanguage
    title: Optional[str] = Field(default=None, max_length=160)
    filename: Optional[str] = Field(default=None, max_length=255)
    project_id: Optional[int] = None
    session_id: Optional[int] = None
    focus_goals: Optional[str] = Field(default=None, max_length=500)

    @field_validator("code")
    @classmethod
    def ensure_non_whitespace(cls, v: str) -> str:
        if not v.strip():
            raise ValueError("Source code cannot be empty or whitespace only.")
        if "\x00" in v:
            raise ValueError("Null bytes are not permitted in source code.")
        return v


class DetectedIssueItem(BaseModel):
    title: str
    severity: str
    category: str
    line_hint: Optional[str] = None
    description: str
    suggestion: str


class CodeSmellItem(BaseModel):
    smell: str
    severity: str
    description: str
    suggestion: str


class PerformanceItem(BaseModel):
    title: str
    impact: str
    description: str
    recommendation: str


class SecurityItem(BaseModel):
    title: str
    severity: str
    description: str
    remediation: str


class ChangeExplanationItem(BaseModel):
    title: str
    detail: str
    category: str = "structure"


class DiffHunkLine(BaseModel):
    type: Literal["context", "added", "removed"]
    old_line: Optional[int] = None
    new_line: Optional[int] = None
    content: str


class DiffStatsResponse(BaseModel):
    added_lines: int
    removed_lines: int
    modified_lines: int
    unchanged_lines: int
    total_original_lines: int
    total_refactored_lines: int
    unified_diff: str
    lines: list[DiffHunkLine]


class AnalysisResultResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    session_id: int
    ai_provider: str
    ai_model: str
    quality_score: int
    readability_score: int
    complexity_score: int
    maintainability_score: int
    summary: str
    detected_issues: list[DetectedIssueItem]
    code_smells: list[CodeSmellItem]
    performance_recommendations: list[PerformanceItem]
    security_observations: list[SecurityItem]
    validation_warnings: list[str]
    static_metrics: dict[str, Any]
    created_at: datetime


class RefactoringResultResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    session_id: int
    ai_provider: str
    ai_model: str
    refactored_code: str
    overall_assessment: str
    quality_score_before: Optional[int] = None
    quality_score_after: Optional[int] = None
    detected_issues: list[DetectedIssueItem]
    code_smells: list[CodeSmellItem]
    performance_recommendations: list[PerformanceItem]
    security_observations: list[SecurityItem]
    explanation_of_changes: list[ChangeExplanationItem]
    expected_benefits: list[str]
    validation_warnings: list[str]
    diff_stats: DiffStatsResponse
    created_at: datetime


class CodeSessionDetailResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    project_id: Optional[int] = None
    project_name: Optional[str] = None
    title: str
    language: str
    original_filename: Optional[str] = None
    original_code: str
    status: str
    created_at: datetime
    updated_at: datetime
    latest_analysis: Optional[AnalysisResultResponse] = None
    latest_refactoring: Optional[RefactoringResultResponse] = None


class CodeSessionSummaryResponse(BaseModel):
    id: int
    project_id: Optional[int] = None
    project_name: Optional[str] = None
    title: str
    language: str
    original_filename: Optional[str] = None
    status: str
    quality_score: Optional[int] = None
    quality_score_after: Optional[int] = None
    issues_count: int = 0
    added_lines: Optional[int] = None
    removed_lines: Optional[int] = None
    modified_lines: Optional[int] = None
    created_at: datetime
    updated_at: datetime


class FileUploadResponse(BaseModel):
    filename: str
    detected_language: SupportedLanguage
    size_bytes: int
    line_count: int
    code: str


# ---------------- Dashboard & AI Status ----------------


class ActivityItemResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    action_type: str
    description: str
    project_id: Optional[int] = None
    session_id: Optional[int] = None
    created_at: datetime


class DashboardSummaryResponse(BaseModel):
    total_projects: int
    total_sessions: int
    total_analyses: int
    total_refactorings: int
    average_quality_score: Optional[float] = None
    average_quality_after: Optional[float] = None
    language_breakdown: dict[str, int]
    recent_projects: list[ProjectResponse]
    recent_sessions: list[CodeSessionSummaryResponse]
    recent_activity: list[ActivityItemResponse]


class ProviderAvailability(BaseModel):
    id: str
    label: str
    configured: bool
    model: str
    masked_key: Optional[str] = None
    detail: str


class AIStatusResponse(BaseModel):
    configured: bool
    active_provider: Optional[str] = None
    active_model: Optional[str] = None
    providers: list[ProviderAvailability]
    setup_instructions: list[str]


class AITestResponse(BaseModel):
    success: bool
    provider: Optional[str] = None
    model: Optional[str] = None
    latency_ms: Optional[int] = None
    message: str
