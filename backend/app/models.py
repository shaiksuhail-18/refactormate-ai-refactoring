"""SQLAlchemy ORM models for users, projects, sessions, analyses, refactorings, and activity."""

from datetime import datetime, timezone
from typing import Any, Optional

from sqlalchemy import JSON, Boolean, DateTime, ForeignKey, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


def utc_now() -> datetime:
    """Return timezone-aware UTC timestamp."""
    return datetime.now(timezone.utc)


class User(Base):
    """Registered RefactorMate user account."""

    __tablename__ = "users"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    email: Mapped[str] = mapped_column(String(255), unique=True, index=True, nullable=False)
    username: Mapped[str] = mapped_column(String(64), unique=True, index=True, nullable=False)
    full_name: Mapped[str] = mapped_column(String(120), nullable=False)
    password_hash: Mapped[str] = mapped_column(String(255), nullable=False)

    role_title: Mapped[str] = mapped_column(String(120), default="Software Engineer", nullable=False)
    bio: Mapped[str] = mapped_column(Text, default="", nullable=False)

    theme_preference: Mapped[str] = mapped_column(String(32), default="midnight", nullable=False)
    preferred_language: Mapped[str] = mapped_column(String(32), default="python", nullable=False)
    preferred_ai_provider: Mapped[str] = mapped_column(String(32), default="auto", nullable=False)
    preferred_ai_model: Mapped[Optional[str]] = mapped_column(String(120), nullable=True)

    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utc_now, onupdate=utc_now, nullable=False
    )

    projects: Mapped[list["Project"]] = relationship(
        back_populates="user", cascade="all, delete-orphan"
    )
    sessions: Mapped[list["CodeSession"]] = relationship(
        back_populates="user", cascade="all, delete-orphan"
    )
    activities: Mapped[list["ActivityLog"]] = relationship(
        back_populates="user", cascade="all, delete-orphan"
    )


class RevokedToken(Base):
    """Server-side blacklist for revoked JWTs on logout."""

    __tablename__ = "revoked_tokens"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    jti: Mapped[str] = mapped_column(String(128), unique=True, index=True, nullable=False)
    revoked_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, nullable=False)
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)


class Project(Base):
    """Logical project grouping multiple code analysis and refactoring sessions."""

    __tablename__ = "projects"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    name: Mapped[str] = mapped_column(String(120), nullable=False)
    description: Mapped[str] = mapped_column(Text, default="", nullable=False)
    primary_language: Mapped[str] = mapped_column(String(32), default="python", nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utc_now, onupdate=utc_now, nullable=False
    )

    user: Mapped["User"] = relationship(back_populates="projects")
    sessions: Mapped[list["CodeSession"]] = relationship(
        back_populates="project", cascade="all, delete-orphan"
    )


class CodeSession(Base):
    """A submitted source code snapshot associated with analysis and refactoring results."""

    __tablename__ = "code_sessions"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    project_id: Mapped[Optional[int]] = mapped_column(
        ForeignKey("projects.id", ondelete="SET NULL"), index=True, nullable=True
    )
    title: Mapped[str] = mapped_column(String(160), nullable=False)
    language: Mapped[str] = mapped_column(String(32), index=True, nullable=False)
    original_filename: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    original_code: Mapped[str] = mapped_column(Text, nullable=False)
    status: Mapped[str] = mapped_column(String(32), default="pending", nullable=False)

    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utc_now, onupdate=utc_now, nullable=False
    )

    user: Mapped["User"] = relationship(back_populates="sessions")
    project: Mapped[Optional["Project"]] = relationship(back_populates="sessions")
    analyses: Mapped[list["AnalysisResult"]] = relationship(
        back_populates="session", cascade="all, delete-orphan", order_by="AnalysisResult.created_at.desc()"
    )
    refactorings: Mapped[list["RefactoringResult"]] = relationship(
        back_populates="session", cascade="all, delete-orphan", order_by="RefactoringResult.created_at.desc()"
    )


class AnalysisResult(Base):
    """Structured AI code quality analysis persisted for a CodeSession."""

    __tablename__ = "analysis_results"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    session_id: Mapped[int] = mapped_column(ForeignKey("code_sessions.id", ondelete="CASCADE"), index=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)

    ai_provider: Mapped[str] = mapped_column(String(48), nullable=False)
    ai_model: Mapped[str] = mapped_column(String(120), nullable=False)

    quality_score: Mapped[int] = mapped_column(Integer, nullable=False)
    readability_score: Mapped[int] = mapped_column(Integer, nullable=False)
    complexity_score: Mapped[int] = mapped_column(Integer, nullable=False)
    maintainability_score: Mapped[int] = mapped_column(Integer, nullable=False)
    summary: Mapped[str] = mapped_column(Text, nullable=False)

    detected_issues: Mapped[list[dict[str, Any]]] = mapped_column(JSON, default=list, nullable=False)
    code_smells: Mapped[list[dict[str, Any]]] = mapped_column(JSON, default=list, nullable=False)
    performance_recommendations: Mapped[list[dict[str, Any]]] = mapped_column(JSON, default=list, nullable=False)
    security_observations: Mapped[list[dict[str, Any]]] = mapped_column(JSON, default=list, nullable=False)
    validation_warnings: Mapped[list[str]] = mapped_column(JSON, default=list, nullable=False)
    static_metrics: Mapped[dict[str, Any]] = mapped_column(JSON, default=dict, nullable=False)

    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, nullable=False)

    session: Mapped["CodeSession"] = relationship(back_populates="analyses")


class RefactoringResult(Base):
    """Structured AI refactored output, change explanations, and diff stats for a CodeSession."""

    __tablename__ = "refactoring_results"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    session_id: Mapped[int] = mapped_column(ForeignKey("code_sessions.id", ondelete="CASCADE"), index=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)

    ai_provider: Mapped[str] = mapped_column(String(48), nullable=False)
    ai_model: Mapped[str] = mapped_column(String(120), nullable=False)

    refactored_code: Mapped[str] = mapped_column(Text, nullable=False)
    overall_assessment: Mapped[str] = mapped_column(Text, default="", nullable=False)
    quality_score_before: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    quality_score_after: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)

    detected_issues: Mapped[list[dict[str, Any]]] = mapped_column(JSON, default=list, nullable=False)
    code_smells: Mapped[list[dict[str, Any]]] = mapped_column(JSON, default=list, nullable=False)
    performance_recommendations: Mapped[list[dict[str, Any]]] = mapped_column(JSON, default=list, nullable=False)
    security_observations: Mapped[list[dict[str, Any]]] = mapped_column(JSON, default=list, nullable=False)
    explanation_of_changes: Mapped[list[dict[str, Any]]] = mapped_column(JSON, default=list, nullable=False)
    expected_benefits: Mapped[list[str]] = mapped_column(JSON, default=list, nullable=False)
    validation_warnings: Mapped[list[str]] = mapped_column(JSON, default=list, nullable=False)
    diff_stats: Mapped[dict[str, Any]] = mapped_column(JSON, default=dict, nullable=False)

    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, nullable=False)

    session: Mapped["CodeSession"] = relationship(back_populates="refactorings")


class ActivityLog(Base):
    """Audit trail of user actions for the dashboard recent activity feed."""

    __tablename__ = "activity_logs"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    project_id: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    session_id: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    action_type: Mapped[str] = mapped_column(String(48), index=True, nullable=False)
    description: Mapped[str] = mapped_column(String(255), nullable=False)
    metadata_json: Mapped[dict[str, Any]] = mapped_column(JSON, default=dict, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, nullable=False)

    user: Mapped["User"] = relationship(back_populates="activities")
