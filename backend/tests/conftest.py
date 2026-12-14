"""Pytest fixtures providing isolated temporary SQLite database and FastAPI TestClient."""

import os
from collections.abc import Generator

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, event
from sqlalchemy.orm import Session, sessionmaker

# Force isolated test settings before importing app modules
os.environ["DATABASE_URL"] = "sqlite:///./data/test_refactormate.db"
os.environ["JWT_SECRET_KEY"] = "pytest-secret-key-at-least-32-characters-long"
os.environ["GEMINI_API_KEY"] = ""
os.environ["OPENAI_API_KEY"] = ""
os.environ["ANTHROPIC_API_KEY"] = ""
os.environ["OLLAMA_ENABLED"] = "false"

from app.config import Settings, get_settings  # noqa: E402
from app.database import Base, get_db  # noqa: E402
from app.main import app  # noqa: E402
from app.utils.rate_limit import rate_limiter  # noqa: E402


@pytest.fixture(autouse=True)
def reset_rate_limiter() -> Generator[None, None, None]:
    rate_limiter.reset()
    yield
    rate_limiter.reset()


@pytest.fixture()
def db_session(tmp_path) -> Generator[Session, None, None]:
    db_file = tmp_path / "test.db"
    engine = create_engine(
        f"sqlite:///{db_file.as_posix()}",
        connect_args={"check_same_thread": False},
        future=True,
    )

    @event.listens_for(engine, "connect")
    def _fk_on(dbapi_conn, _rec):
        cur = dbapi_conn.cursor()
        cur.execute("PRAGMA foreign_keys=ON")
        cur.close()

    Base.metadata.create_all(bind=engine)
    TestingSession = sessionmaker(autocommit=False, autoflush=False, bind=engine)
    session = TestingSession()
    try:
        yield session
    finally:
        session.close()
        engine.dispose()


@pytest.fixture()
def test_settings() -> Settings:
    return Settings(
        jwt_secret_key="pytest-secret-key-at-least-32-characters-long",
        database_url="sqlite:///:memory:",
        gemini_api_key="",
        openai_api_key="",
        anthropic_api_key="",
        ollama_enabled=False,
        max_upload_bytes=4096,
        ai_rate_limit_per_minute=20,
        auth_rate_limit_per_minute=30,
    )


@pytest.fixture()
def client(db_session: Session, test_settings: Settings) -> Generator[TestClient, None, None]:
    def _override_get_db():
        yield db_session

    def _override_get_settings():
        return test_settings

    app.dependency_overrides[get_db] = _override_get_db
    app.dependency_overrides[get_settings] = _override_get_settings
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()


@pytest.fixture()
def auth_headers(client: TestClient) -> dict[str, str]:
    resp = client.post(
        "/api/auth/register",
        json={
            "email": "dev@refactormate.io",
            "username": "devtester",
            "full_name": "Dev Tester",
            "password": "Password123",
        },
    )
    assert resp.status_code == 201, resp.text
    token = resp.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}
