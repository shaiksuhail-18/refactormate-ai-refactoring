"""Core AI code analysis, AI refactoring, secure file upload, and diff endpoints (no login required)."""

from typing import Optional

from fastapi import APIRouter, Depends, File, HTTPException, Request, UploadFile, status
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.ai.provider import AINotConfiguredError, AIProviderError
from app.ai.service import perform_code_analysis, perform_code_refactoring
from app.config import Settings, get_settings
from app.database import get_db
from app.models import (
    ActivityLog,
    AnalysisResult,
    CodeSession,
    Project,
    RefactoringResult,
)
from app.schemas import (
    AnalysisResultResponse,
    CodeActionRequest,
    CodeSessionDetailResponse,
    DiffStatsResponse,
    FileUploadResponse,
    RefactoringResultResponse,
)
from app.utils.client_id import get_or_create_preferences, require_workspace
from app.utils.diff_utils import compute_code_diff
from app.utils.file_validation import validate_and_read_code_file
from app.utils.rate_limit import client_ip, rate_limiter

router = APIRouter(prefix="/code", tags=["code-intelligence"])


class DiffCompareRequest(BaseModel):
    original_code: str = Field(max_length=150000)
    refactored_code: str = Field(max_length=150000)


def _resolve_or_create_session(
    db: Session,
    client_id: str,
    payload: CodeActionRequest,
    status_label: str,
) -> CodeSession:
    project: Optional[Project] = None
    if payload.project_id is not None:
        project = (
            db.query(Project)
            .filter(Project.id == payload.project_id, Project.client_id == client_id)
            .first()
        )
        if project is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Selected project was not found.",
            )

    if payload.session_id is not None:
        existing = (
            db.query(CodeSession)
            .filter(CodeSession.id == payload.session_id, CodeSession.client_id == client_id)
            .first()
        )
        if existing is not None and existing.original_code == payload.code and existing.language == payload.language:
            if project is not None:
                existing.project_id = project.id
            if payload.title:
                existing.title = payload.title.strip()
            existing.status = status_label
            return existing

    auto_title = (
        payload.title.strip()
        if payload.title and payload.title.strip()
        else (payload.filename or f"{payload.language.upper()} Refactoring Session")
    )
    session = CodeSession(
        client_id=client_id,
        project_id=project.id if project else None,
        title=auto_title[:160],
        language=payload.language,
        original_filename=payload.filename,
        original_code=payload.code,
        status=status_label,
    )
    db.add(session)
    db.flush()
    return session


def build_session_detail(session: CodeSession) -> CodeSessionDetailResponse:
    latest_analysis = (
        AnalysisResultResponse.model_validate(session.analyses[0])
        if session.analyses
        else None
    )
    latest_refactoring = (
        RefactoringResultResponse.model_validate(session.refactorings[0])
        if session.refactorings
        else None
    )
    return CodeSessionDetailResponse(
        id=session.id,
        project_id=session.project_id,
        project_name=session.project.name if session.project else None,
        title=session.title,
        language=session.language,
        original_filename=session.original_filename,
        original_code=session.original_code,
        status=session.status,
        created_at=session.created_at,
        updated_at=session.updated_at,
        latest_analysis=latest_analysis,
        latest_refactoring=latest_refactoring,
    )


@router.post("/upload", response_model=FileUploadResponse)
async def upload_code_file(
    request: Request,
    file: UploadFile = File(...),
    client_id: str = Depends(require_workspace),
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> FileUploadResponse:
    """Validate and parse an uploaded source code file without executing it."""
    rate_limiter.check(f"upload:{client_id}:{client_ip(request)}", limit=30, window_seconds=60)
    safe_name, detected_lang, text, size_bytes = await validate_and_read_code_file(
        file, settings.max_upload_bytes
    )

    db.add(
        ActivityLog(
            client_id=client_id,
            action_type="file_uploaded",
            description=f"Loaded file '{safe_name}' ({detected_lang}, {size_bytes} bytes).",
        )
    )
    db.commit()

    return FileUploadResponse(
        filename=safe_name,
        detected_language=detected_lang,  # type: ignore[arg-type]
        size_bytes=size_bytes,
        line_count=len(text.splitlines()),
        code=text,
    )


@router.post("/analyze", response_model=CodeSessionDetailResponse)
async def analyze_code(
    payload: CodeActionRequest,
    request: Request,
    client_id: str = Depends(require_workspace),
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> CodeSessionDetailResponse:
    """Analyze code quality, smells, security, and performance via configured AI provider."""
    rate_limiter.check(f"ai:{client_id}:{client_ip(request)}", settings.ai_rate_limit_per_minute, 60)

    if len(payload.code) > settings.max_code_chars:
        raise HTTPException(
            status_code=status.HTTP_413_CONTENT_TOO_LARGE,
            detail=f"Code input exceeds {settings.max_code_chars} characters.",
        )

    prefs = get_or_create_preferences(db, client_id)
    try:
        analysis_data = await perform_code_analysis(
            code=payload.code,
            language=payload.language,
            settings=settings,
            preferred_provider=prefs.preferred_ai_provider,
            preferred_model=prefs.preferred_ai_model,
            focus_goals=payload.focus_goals,
        )
    except AINotConfiguredError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail={
                "code": "AI_NOT_CONFIGURED",
                "message": exc.message,
                "ai_status": exc.status_info,
            },
        )
    except AIProviderError as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail={
                "code": "AI_PROVIDER_ERROR",
                "message": exc.message,
                "provider": exc.provider,
            },
        )

    session = _resolve_or_create_session(db, client_id, payload, status_label="analyzed")
    analysis_record = AnalysisResult(
        session_id=session.id,
        client_id=client_id,
        **analysis_data,
    )
    db.add(analysis_record)
    db.add(
        ActivityLog(
            client_id=client_id,
            project_id=session.project_id,
            session_id=session.id,
            action_type="code_analyzed",
            description=f"Analyzed '{session.title}' ({session.language}) — Quality {analysis_data['quality_score']}/100.",
        )
    )
    db.commit()
    db.refresh(session)
    return build_session_detail(session)


@router.post("/refactor", response_model=CodeSessionDetailResponse)
async def refactor_code(
    payload: CodeActionRequest,
    request: Request,
    client_id: str = Depends(require_workspace),
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> CodeSessionDetailResponse:
    """Refactor source code via configured AI provider, store diff stats, and explain changes."""
    rate_limiter.check(f"ai:{client_id}:{client_ip(request)}", settings.ai_rate_limit_per_minute, 60)

    if len(payload.code) > settings.max_code_chars:
        raise HTTPException(
            status_code=status.HTTP_413_CONTENT_TOO_LARGE,
            detail=f"Code input exceeds {settings.max_code_chars} characters.",
        )

    prefs = get_or_create_preferences(db, client_id)
    try:
        refactor_data = await perform_code_refactoring(
            code=payload.code,
            language=payload.language,
            settings=settings,
            preferred_provider=prefs.preferred_ai_provider,
            preferred_model=prefs.preferred_ai_model,
            focus_goals=payload.focus_goals,
        )
    except AINotConfiguredError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail={
                "code": "AI_NOT_CONFIGURED",
                "message": exc.message,
                "ai_status": exc.status_info,
            },
        )
    except AIProviderError as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail={
                "code": "AI_PROVIDER_ERROR",
                "message": exc.message,
                "provider": exc.provider,
            },
        )

    session = _resolve_or_create_session(db, client_id, payload, status_label="refactored")
    refactor_record = RefactoringResult(
        session_id=session.id,
        client_id=client_id,
        **refactor_data,
    )
    db.add(refactor_record)
    db.add(
        ActivityLog(
            client_id=client_id,
            project_id=session.project_id,
            session_id=session.id,
            action_type="code_refactored",
            description=(
                f"Refactored '{session.title}' ({session.language}) "
                f"[{refactor_data['quality_score_before']} -> {refactor_data['quality_score_after']}/100]."
            ),
        )
    )
    db.commit()
    db.refresh(session)
    return build_session_detail(session)


@router.post("/diff", response_model=DiffStatsResponse)
def compute_diff(payload: DiffCompareRequest) -> DiffStatsResponse:
    """Compute structured line-by-line diff stats between two code snippets."""
    stats = compute_code_diff(payload.original_code, payload.refactored_code)
    return DiffStatsResponse(**stats)
