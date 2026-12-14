"""Health check and AI provider availability/test endpoints."""

from typing import Optional

import jwt
from fastapi import APIRouter, Depends, Request
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.ai.provider import get_ai_status, test_provider_connection
from app.auth.dependencies import get_current_user
from app.auth.security import decode_access_token
from app.config import Settings, get_settings
from app.database import get_db
from app.models import RevokedToken, User
from app.schemas import AIStatusResponse, AITestResponse
from app.utils.rate_limit import rate_limiter

router = APIRouter(tags=["health-and-ai"])
_optional_bearer = HTTPBearer(auto_error=False)


def _get_optional_user(
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(_optional_bearer),
    db: Session = Depends(get_db),
) -> Optional[User]:
    if credentials is None or credentials.scheme.lower() != "bearer":
        return None
    try:
        payload = decode_access_token(credentials.credentials)
        user_id = int(payload["sub"])
        jti = str(payload["jti"])
    except (jwt.PyJWTError, KeyError, ValueError):
        return None
    if db.query(RevokedToken).filter(RevokedToken.jti == jti).first() is not None:
        return None
    return db.query(User).filter(User.id == user_id, User.is_active.is_(True)).first()


@router.get("/health")
def health_check(db: Session = Depends(get_db)) -> dict[str, str]:
    """Verify API and database connectivity."""
    db.execute(text("SELECT 1"))
    return {"status": "ok", "database": "connected"}


@router.get("/ai/status", response_model=AIStatusResponse)
def ai_status(
    settings: Settings = Depends(get_settings),
    user: Optional[User] = Depends(_get_optional_user),
) -> AIStatusResponse:
    """Return non-secret AI provider configuration status and setup guidance."""
    pref_provider = user.preferred_ai_provider if user else None
    pref_model = user.preferred_ai_model if user else None
    info = get_ai_status(settings, pref_provider, pref_model)
    return AIStatusResponse(**info)


@router.post("/ai/test", response_model=AITestResponse)
async def ai_test(
    request: Request,
    settings: Settings = Depends(get_settings),
    current_user: User = Depends(get_current_user),
) -> AITestResponse:
    """Test live connectivity to the active AI provider."""
    rate_limiter.check(f"ai-test:{current_user.id}", limit=10, window_seconds=60)
    result = await test_provider_connection(
        settings=settings,
        preferred_provider=current_user.preferred_ai_provider,
        preferred_model=current_user.preferred_ai_model,
    )
    return AITestResponse(**result)
