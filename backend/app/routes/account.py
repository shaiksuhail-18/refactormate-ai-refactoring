"""User account profile and workspace/AI preference routes."""

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.auth.dependencies import get_current_user
from app.database import get_db
from app.models import ActivityLog, User
from app.schemas import UserProfileUpdate, UserResponse, UserSettingsUpdate

router = APIRouter(prefix="/account", tags=["account"])


@router.get("", response_model=UserResponse)
def get_account(current_user: User = Depends(get_current_user)) -> UserResponse:
    """Return current user account profile and preferences."""
    return UserResponse.model_validate(current_user)


@router.patch("/profile", response_model=UserResponse)
def update_profile(
    payload: UserProfileUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> UserResponse:
    """Update user profile information."""
    if payload.full_name is not None:
        current_user.full_name = payload.full_name.strip()
    if payload.role_title is not None:
        current_user.role_title = payload.role_title.strip()
    if payload.bio is not None:
        current_user.bio = payload.bio.strip()

    db.add(
        ActivityLog(
            user_id=current_user.id,
            action_type="settings_updated",
            description="Updated profile information.",
        )
    )
    db.commit()
    db.refresh(current_user)
    return UserResponse.model_validate(current_user)


@router.patch("/preferences", response_model=UserResponse)
def update_preferences(
    payload: UserSettingsUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> UserResponse:
    """Update theme, default language, and AI provider preferences."""
    if payload.theme_preference is not None:
        current_user.theme_preference = payload.theme_preference
    if payload.preferred_language is not None:
        current_user.preferred_language = payload.preferred_language
    if payload.preferred_ai_provider is not None:
        current_user.preferred_ai_provider = payload.preferred_ai_provider
    if payload.preferred_ai_model is not None:
        clean_model = payload.preferred_ai_model.strip()
        current_user.preferred_ai_model = clean_model if clean_model else None

    db.add(
        ActivityLog(
            user_id=current_user.id,
            action_type="settings_updated",
            description="Updated workspace and AI preferences.",
        )
    )
    db.commit()
    db.refresh(current_user)
    return UserResponse.model_validate(current_user)
