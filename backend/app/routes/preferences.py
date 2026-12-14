"""Application preferences routes (theme, default language, AI provider) with no personal data."""

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import ActivityLog
from app.schemas import AppPreferencesResponse, AppPreferencesUpdate
from app.utils.client_id import get_or_create_preferences, require_workspace

router = APIRouter(prefix="/preferences", tags=["preferences"])


@router.get("", response_model=AppPreferencesResponse)
def get_preferences(
    client_id: str = Depends(require_workspace),
    db: Session = Depends(get_db),
) -> AppPreferencesResponse:
    """Return current anonymous workspace application preferences."""
    prefs = get_or_create_preferences(db, client_id)
    return AppPreferencesResponse.model_validate(prefs)


@router.patch("", response_model=AppPreferencesResponse)
def update_preferences(
    payload: AppPreferencesUpdate,
    client_id: str = Depends(require_workspace),
    db: Session = Depends(get_db),
) -> AppPreferencesResponse:
    """Update theme, default language, and AI provider preferences."""
    prefs = get_or_create_preferences(db, client_id)

    if payload.theme_preference is not None:
        prefs.theme_preference = payload.theme_preference
    if payload.preferred_language is not None:
        prefs.preferred_language = payload.preferred_language
    if payload.preferred_ai_provider is not None:
        prefs.preferred_ai_provider = payload.preferred_ai_provider
    if payload.preferred_ai_model is not None:
        clean_model = payload.preferred_ai_model.strip()
        prefs.preferred_ai_model = clean_model if clean_model else None

    db.add(
        ActivityLog(
            client_id=client_id,
            action_type="preferences_updated",
            description="Updated application and AI preferences.",
        )
    )
    db.commit()
    db.refresh(prefs)
    return AppPreferencesResponse.model_validate(prefs)
