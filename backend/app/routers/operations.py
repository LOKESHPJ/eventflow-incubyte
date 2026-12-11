import os
from pathlib import Path

from fastapi import APIRouter, HTTPException
from fastapi.responses import FileResponse
from sqlalchemy import text

from ..database import engine
from ..observability import logger
from ..version import __version__

router = APIRouter(tags=["Operations"])

STATIC_DIR = Path(__file__).resolve().parents[2] / "static"


@router.get("/", include_in_schema=False)
def root():
    """Serve the built SPA when present, otherwise return the API index."""
    index = STATIC_DIR / "index.html"
    if os.getenv("SERVE_STATIC", "1") == "1" and index.exists():
        return FileResponse(index)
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
