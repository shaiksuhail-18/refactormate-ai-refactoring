"""Dashboard metrics endpoint backed by real database queries without user authentication."""

from collections import Counter

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import ActivityLog, AnalysisResult, CodeSession, Project, RefactoringResult
from app.routes.history import to_session_summary
from app.routes.projects import to_project_response
from app.schemas import ActivityItemResponse, DashboardSummaryResponse
from app.utils.client_id import require_workspace

router = APIRouter(prefix="/dashboard", tags=["dashboard"])


@router.get("/summary", response_model=DashboardSummaryResponse)
def get_dashboard_summary(
    client_id: str = Depends(require_workspace),
    db: Session = Depends(get_db),
) -> DashboardSummaryResponse:
    """Aggregate workspace metrics, quality scores, recent projects, sessions, and activity."""
    projects = (
        db.query(Project)
        .filter(Project.client_id == client_id)
        .order_by(Project.updated_at.desc())
        .all()
    )
    sessions = (
        db.query(CodeSession)
        .filter(CodeSession.client_id == client_id)
        .order_by(CodeSession.updated_at.desc())
        .all()
    )
    analyses = (
        db.query(AnalysisResult)
        .filter(AnalysisResult.client_id == client_id)
        .all()
    )
    refactorings = (
        db.query(RefactoringResult)
        .filter(RefactoringResult.client_id == client_id)
        .all()
    )
    activities = (
        db.query(ActivityLog)
        .filter(ActivityLog.client_id == client_id)
        .order_by(ActivityLog.created_at.desc())
        .limit(12)
        .all()
    )

    before_scores = [a.quality_score for a in analyses] + [
        r.quality_score_before for r in refactorings if r.quality_score_before is not None
    ]
    after_scores = [
        r.quality_score_after for r in refactorings if r.quality_score_after is not None
    ]

    avg_before = round(sum(before_scores) / len(before_scores), 1) if before_scores else None
    avg_after = round(sum(after_scores) / len(after_scores), 1) if after_scores else None

    lang_counts = dict(Counter(s.language for s in sessions))

    return DashboardSummaryResponse(
        total_projects=len(projects),
        total_sessions=len(sessions),
        total_analyses=len(analyses),
        total_refactorings=len(refactorings),
        average_quality_score=avg_before,
        average_quality_after=avg_after,
        language_breakdown=lang_counts,
        recent_projects=[to_project_response(p) for p in projects[:4]],
        recent_sessions=[to_session_summary(s) for s in sessions[:6]],
        recent_activity=[ActivityItemResponse.model_validate(a) for a in activities],
    )
