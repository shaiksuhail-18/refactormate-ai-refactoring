"""Anonymous workspace client-ID resolution and starter project initialization."""

import re

from fastapi import Depends, Header
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import AppPreference, Project

DEFAULT_CLIENT_ID = "local-workspace"
_CLIENT_ID_PATTERN = re.compile(r"^[a-zA-Z0-9_-]{3,64}$")


def get_client_id(
    x_client_id: str | None = Header(default=None, alias="X-Client-Id"),
) -> str:
    """Resolve an anonymous workspace ID from X-Client-Id header or default local workspace."""
    if x_client_id:
        candidate = x_client_id.strip()
        if _CLIENT_ID_PATTERN.match(candidate):
            return candidate
    return DEFAULT_CLIENT_ID


def get_or_create_preferences(db: Session, client_id: str) -> AppPreference:
    """Return existing workspace preferences or create defaults without personal info."""
    prefs = db.query(AppPreference).filter(AppPreference.client_id == client_id).first()
    if prefs is None:
        prefs = AppPreference(client_id=client_id)
        db.add(prefs)
        db.commit()
        db.refresh(prefs)
    return prefs


def ensure_default_project(db: Session, client_id: str) -> None:
    """Ensure the anonymous workspace starts with a default starter project."""
    has_any = db.query(Project.id).filter(Project.client_id == client_id).first()
    if has_any is None:
        db.add(
            Project(
                client_id=client_id,
                name="General Snippets",
                description="Default workspace for code quality audits and refactorings.",
                primary_language="python",
            )
        )
        db.commit()


def require_workspace(
    client_id: str = Depends(get_client_id),
    db: Session = Depends(get_db),
) -> str:
    """FastAPI dependency initializing anonymous workspace defaults and returning client_id."""
    get_or_create_preferences(db, client_id)
    ensure_default_project(db, client_id)
    return client_id
