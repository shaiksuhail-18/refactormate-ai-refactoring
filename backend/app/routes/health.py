"""Health check and AI provider availability/test endpoints (no auth required)."""

from fastapi import APIRouter, Depends, Request
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.ai.provider import get_ai_status, test_provider_connection
from app.config import Settings, get_settings
from app.database import get_db
from app.schemas import AIStatusResponse, AITestResponse
from app.utils.client_id import get_client_id, get_or_create_preferences
from app.utils.rate_limit import client_ip, rate_limiter

router = APIRouter(tags=["health-and-ai"])


@router.get("/health")
def health_check(db: Session = Depends(get_db)) -> dict[str, str]:
    """Verify API and database connectivity."""
    db.execute(text("SELECT 1"))
    return {"status": "ok", "database": "connected"}


@router.get("/ai/status", response_model=AIStatusResponse)
def ai_status(
    client_id: str = Depends(get_client_id),
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> AIStatusResponse:
    """Return non-secret AI provider configuration status and setup guidance."""
    prefs = get_or_create_preferences(db, client_id)
    info = get_ai_status(settings, prefs.preferred_ai_provider, prefs.preferred_ai_model)
    return AIStatusResponse(**info)


@router.post("/ai/test", response_model=AITestResponse)
async def ai_test(
    request: Request,
    client_id: str = Depends(get_client_id),
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> AITestResponse:
    """Test live connectivity to the active AI provider."""
    rate_limiter.check(f"ai-test:{client_id}:{client_ip(request)}", limit=10, window_seconds=60)
    prefs = get_or_create_preferences(db, client_id)
    result = await test_provider_connection(
        settings=settings,
        preferred_provider=prefs.preferred_ai_provider,
        preferred_model=prefs.preferred_ai_model,
    )
    return AITestResponse(**result)
