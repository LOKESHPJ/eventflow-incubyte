from fastapi import APIRouter, HTTPException
from sqlalchemy import text

from ..database import engine
from ..observability import logger
from ..version import __version__

router = APIRouter(tags=["Operations"])


@router.get("/", include_in_schema=False)
def root():
    """Small service index for humans and uptime checks."""
    return {
        "service": "eventflow-api",
        "version": __version__,
        "docs": "/docs",
        "health": "/health",
        "readiness": "/ready",
    }


@router.get("/health", summary="Liveness probe")
def health():
    return {"status": "ok", "service": "eventflow-api", "version": __version__}


@router.get("/ready", summary="Readiness probe")
def ready():
    """Confirm the API is up and the database accepts a query."""
    try:
        with engine.connect() as connection:
            connection.execute(text("SELECT 1"))
    except Exception as exc:  # pragma: no cover - defensive path
        logger.error("readiness_failed error=%s", exc)
        raise HTTPException(status_code=503, detail="Database unavailable") from exc
    return {"status": "ready", "database": "ok"}
