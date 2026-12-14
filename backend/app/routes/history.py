"""Session history search, retrieval, and deletion endpoints."""

from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import or_
from sqlalchemy.orm import Session

from app.auth.dependencies import get_current_user
from app.database import get_db
from app.models import ActivityLog, CodeSession, User
from app.routes.refactor import _build_session_detail
from app.schemas import CodeSessionDetailResponse, CodeSessionSummaryResponse

router = APIRouter(prefix="/history", tags=["history"])


def to_session_summary(session: CodeSession) -> CodeSessionSummaryResponse:
    latest_analysis = session.analyses[0] if session.analyses else None
    latest_refactor = session.refactorings[0] if session.refactorings else None

    quality_score = (
        latest_analysis.quality_score
        if latest_analysis
        else (latest_refactor.quality_score_before if latest_refactor else None)
    )
    quality_after = latest_refactor.quality_score_after if latest_refactor else None

    issues_count = 0
    if latest_analysis:
        issues_count = len(latest_analysis.detected_issues) + len(latest_analysis.code_smells)
    elif latest_refactor:
        issues_count = len(latest_refactor.detected_issues) + len(latest_refactor.code_smells)

    diff = latest_refactor.diff_stats if latest_refactor else {}
    return CodeSessionSummaryResponse(
        id=session.id,
        project_id=session.project_id,
        project_name=session.project.name if session.project else None,
        title=session.title,
        language=session.language,
        original_filename=session.original_filename,
        status=session.status,
        quality_score=quality_score,
        quality_score_after=quality_after,
        issues_count=issues_count,
        added_lines=diff.get("added_lines"),
        removed_lines=diff.get("removed_lines"),
        modified_lines=diff.get("modified_lines"),
        created_at=session.created_at,
        updated_at=session.updated_at,
    )


@router.get("", response_model=list[CodeSessionSummaryResponse])
def list_history(
    q: Optional[str] = Query(default=None, max_length=120),
    language: Optional[str] = Query(default=None, max_length=32),
    project_id: Optional[int] = Query(default=None),
    session_status: Optional[str] = Query(default=None, alias="status", max_length=32),
    limit: int = Query(default=50, ge=1, le=200),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[CodeSessionSummaryResponse]:
    """List and search previous code analysis and refactoring sessions."""
    query = db.query(CodeSession).filter(CodeSession.user_id == current_user.id)

    if language:
        query = query.filter(CodeSession.language == language.lower().strip())
    if project_id is not None:
        query = query.filter(CodeSession.project_id == project_id)
    if session_status:
        query = query.filter(CodeSession.status == session_status.lower().strip())
    if q and q.strip():
        pattern = f"%{q.strip()}%"
        query = query.filter(
            or_(
                CodeSession.title.ilike(pattern),
                CodeSession.original_filename.ilike(pattern),
                CodeSession.original_code.ilike(pattern),
            )
        )

    sessions = query.order_by(CodeSession.updated_at.desc()).limit(limit).all()
    return [to_session_summary(s) for s in sessions]


@router.get("/{session_id}", response_model=CodeSessionDetailResponse)
def get_history_item(
    session_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> CodeSessionDetailResponse:
    """Retrieve complete session details including analysis and refactoring outputs."""
    session = (
        db.query(CodeSession)
        .filter(CodeSession.id == session_id, CodeSession.user_id == current_user.id)
        .first()
    )
    if session is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Session not found.")
    return _build_session_detail(session)


@router.delete("/{session_id}")
def delete_history_item(
    session_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict[str, str]:
    """Delete a saved code session and its child analysis/refactoring records."""
    session = (
        db.query(CodeSession)
        .filter(CodeSession.id == session_id, CodeSession.user_id == current_user.id)
        .first()
    )
    if session is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Session not found.")

    title = session.title
    db.delete(session)
    db.add(
        ActivityLog(
            user_id=current_user.id,
            action_type="history_deleted",
            description=f"Deleted session '{title}'.",
        )
    )
    db.commit()
    return {"message": f"Session '{title}' deleted."}
