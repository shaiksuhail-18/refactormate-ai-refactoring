"""FastAPI entrypoint for RefactorMate backend."""

import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.config import get_settings
from app.database import init_db
from app.logging_config import configure_logging
from app.routes import account, auth, dashboard, health, history, projects, refactor

settings = get_settings()
configure_logging(debug=settings.debug)
logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(_app: FastAPI):
    logger.info("Initializing RefactorMate database and API services...")
    init_db()
    yield
    logger.info("Shutting down RefactorMate API services.")


app = FastAPI(
    title="RefactorMate API",
    description="AI-Powered Code Quality Analysis and Refactoring REST API",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.middleware("http")
async def add_security_headers(request: Request, call_next):
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    return response


@app.exception_handler(Exception)
async def unhandled_exception_handler(_request: Request, exc: Exception):
    logger.exception("Unhandled server exception: %s", type(exc).__name__)
    return JSONResponse(
        status_code=500,
        content={"detail": "An unexpected internal server error occurred."},
    )


api_prefix = settings.api_prefix.rstrip("/")
app.include_router(health.router, prefix=api_prefix)
app.include_router(auth.router, prefix=api_prefix)
app.include_router(projects.router, prefix=api_prefix)
app.include_router(refactor.router, prefix=api_prefix)
app.include_router(history.router, prefix=api_prefix)
app.include_router(dashboard.router, prefix=api_prefix)
app.include_router(account.router, prefix=api_prefix)


@app.get("/")
def root() -> dict[str, str]:
    return {
        "name": "RefactorMate API",
        "docs": "/docs",
        "health": f"{api_prefix}/health",
    }
