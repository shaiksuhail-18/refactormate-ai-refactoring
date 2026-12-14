"""Application configuration loaded securely from environment variables."""

from functools import lru_cache
from pathlib import Path
from typing import List

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict

BACKEND_DIR = Path(__file__).resolve().parent.parent
PROJECT_ROOT = BACKEND_DIR.parent


class Settings(BaseSettings):
    """Central configuration for RefactorMate FastAPI backend."""

    model_config = SettingsConfigDict(
        env_file=(str(PROJECT_ROOT / ".env"), str(BACKEND_DIR / ".env")),
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )

    app_name: str = "RefactorMate"
    app_env: str = "development"
    debug: bool = False
    api_prefix: str = "/api"

    # Security & JWT
    jwt_secret_key: str = Field(
        default="dev-only-insecure-secret-change-via-env-before-prod-32chars",
        min_length=16,
    )
    jwt_algorithm: str = "HS256"
    access_token_expire_minutes: int = 1440

    # CORS
    cors_origins: str = "http://localhost:5173,http://127.0.0.1:5173"

    # Database
    database_url: str = "sqlite:///./data/refactormate.db"

    # AI Providers
    ai_provider: str = "auto"  # auto | gemini | openai | anthropic | ollama
    ai_timeout_seconds: float = 60.0

    gemini_api_key: str = ""
    gemini_model: str = "gemini-2.5-flash"

    openai_api_key: str = ""
    openai_model: str = "gpt-4o-mini"
    openai_base_url: str = "https://api.openai.com/v1"

    anthropic_api_key: str = ""
    anthropic_model: str = "claude-3-5-sonnet-latest"

    ollama_enabled: bool = False
    ollama_base_url: str = "http://localhost:11434"
    ollama_model: str = "qwen2.5-coder:7b"

    # Limits & Validation
    max_upload_bytes: int = 262144  # 256 KB
    max_code_chars: int = 150000
    ai_rate_limit_per_minute: int = 20
    auth_rate_limit_per_minute: int = 30

    @property
    def cors_origin_list(self) -> List[str]:
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]

    @property
    def resolved_database_url(self) -> str:
        """Resolve relative SQLite paths relative to the backend directory."""
        url = self.database_url.strip()
        if url.startswith("sqlite:///./"):
            rel_path = url.removeprefix("sqlite:///./")
            db_path = (BACKEND_DIR / rel_path).resolve()
            db_path.parent.mkdir(parents=True, exist_ok=True)
            return f"sqlite:///{db_path.as_posix()}"
        return url


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    """Return cached settings instance."""
    return Settings()
