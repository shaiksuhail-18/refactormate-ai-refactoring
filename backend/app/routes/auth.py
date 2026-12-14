"""Authentication routes: register, login, logout, current user, password update."""

from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy import or_
from sqlalchemy.orm import Session

from app.auth.dependencies import AuthContext, get_auth_context, get_current_user
from app.auth.security import create_access_token, hash_password, verify_password
from app.config import Settings, get_settings
from app.database import get_db
from app.models import ActivityLog, Project, RevokedToken, User
from app.schemas import (
    AuthTokenResponse,
    PasswordChangeRequest,
    UserLoginRequest,
    UserRegisterRequest,
    UserResponse,
)
from app.utils.rate_limit import client_ip, rate_limiter

router = APIRouter(prefix="/auth", tags=["authentication"])


@router.post("/register", response_model=AuthTokenResponse, status_code=status.HTTP_201_CREATED)
def register(
    payload: UserRegisterRequest,
    request: Request,
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> AuthTokenResponse:
    """Register a new user account, create a default starter project, and return a session JWT."""
    rate_limiter.check(f"auth:reg:{client_ip(request)}", settings.auth_rate_limit_per_minute, 60)

    normalized_email = payload.email.strip().lower()
    normalized_username = payload.username.strip()

    existing = (
        db.query(User)
        .filter(
            or_(
                User.email == normalized_email,
                User.username.ilike(normalized_username),
            )
        )
        .first()
    )
    if existing is not None:
        if existing.email == normalized_email:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="An account with this email address already exists.",
            )
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="This username is already taken.",
        )

    user = User(
        email=normalized_email,
        username=normalized_username,
        full_name=payload.full_name.strip(),
        password_hash=hash_password(payload.password),
    )
    db.add(user)
    db.flush()

    starter_project = Project(
        user_id=user.id,
        name="General Snippets",
        description="Default workspace for quick code analyses and refactorings.",
        primary_language="python",
    )
    db.add(starter_project)
    db.add(
        ActivityLog(
            user_id=user.id,
            action_type="register",
            description=f"Account created for @{user.username}.",
        )
    )
    db.commit()
    db.refresh(user)

    token, _jti, _exp = create_access_token(user.id, user.username)
    return AuthTokenResponse(
        access_token=token,
        expires_in_minutes=settings.access_token_expire_minutes,
        user=UserResponse.model_validate(user),
    )


@router.post("/login", response_model=AuthTokenResponse)
def login(
    payload: UserLoginRequest,
    request: Request,
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> AuthTokenResponse:
    """Authenticate by email or username and return a session JWT."""
    rate_limiter.check(f"auth:login:{client_ip(request)}", settings.auth_rate_limit_per_minute, 60)

    identifier = payload.identifier.strip()
    user = (
        db.query(User)
        .filter(
            or_(
                User.email == identifier.lower(),
                User.username.ilike(identifier),
            )
        )
        .first()
    )

    if user is None or not verify_password(payload.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email/username or password.",
        )
    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="This account is inactive.",
        )

    db.add(
        ActivityLog(
            user_id=user.id,
            action_type="login",
            description="Signed in to RefactorMate.",
        )
    )
    db.commit()

    token, _jti, _exp = create_access_token(user.id, user.username)
    return AuthTokenResponse(
        access_token=token,
        expires_in_minutes=settings.access_token_expire_minutes,
        user=UserResponse.model_validate(user),
    )


@router.post("/logout")
def logout(
    auth: AuthContext = Depends(get_auth_context),
    db: Session = Depends(get_db),
) -> dict[str, str]:
    """Revoke the current JWT token on the server."""
    if db.query(RevokedToken).filter(RevokedToken.jti == auth.jti).first() is None:
        db.add(
            RevokedToken(
                jti=auth.jti,
                expires_at=datetime.fromtimestamp(auth.exp_ts, tz=timezone.utc),
            )
        )
        db.add(
            ActivityLog(
                user_id=auth.user.id,
                action_type="logout",
                description="Signed out of RefactorMate.",
            )
        )
        db.commit()
    return {"message": "Successfully logged out."}


@router.get("/me", response_model=UserResponse)
def get_me(current_user: User = Depends(get_current_user)) -> UserResponse:
    """Return the authenticated user's profile."""
    return UserResponse.model_validate(current_user)


@router.post("/password")
def change_password(
    payload: PasswordChangeRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict[str, str]:
    """Verify current password and update with a new Argon2id hash."""
    if not verify_password(payload.current_password, current_user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Current password is incorrect.",
        )

    current_user.password_hash = hash_password(payload.new_password)
    db.add(
        ActivityLog(
            user_id=current_user.id,
            action_type="settings_updated",
            description="Updated account password.",
        )
    )
    db.commit()
    return {"message": "Password updated successfully."}
