import os
import time
import uuid

from pathlib import Path

from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from .config import CORS_ORIGINS
from .database import Base, engine
from .observability import logger
from .routers import operations
from .routers import auth
from .routers import events
from .routers import bookings
from .routers import seating
from .routers import admin
from .version import __version__

Base.metadata.create_all(bind=engine)


def _seed_if_empty() -> None:
    """Seed a fresh demo database and always restore the demo logins."""
    if os.getenv("SEED_DEMO", "0") != "1":
        return
    from .database import SessionLocal
    from . import models

    try:
        import seed_seating
    except Exception:  # pragma: no cover - deployment convenience only
        logger.exception("demo seed module unavailable")
        return

    db = SessionLocal()
    try:
        if db.query(models.Event).count() == 0:
            seed_seating.main()
            logger.info("demo catalogue seeded on first boot")
        seed_seating.ensure_demo_accounts(db)
        logger.info("demo accounts ensured on boot")
    except Exception:  # pragma: no cover - deployment convenience only
        logger.exception("demo seeding failed; start the app and run seed_seating.py")
    finally:
        db.close()


_seed_if_empty()

TAGS = [
    {"name": "Operations", "description": "Liveness, readiness and service metadata."},
    {"name": "Authentication", "description": "Registration, login and the current profile."},
    {"name": "Events", "description": "Event discovery, search and admin event management."},
    {"name": "Bookings", "description": "Ticket reservation and cancellation."},
    {"name": "Seating", "description": "Venue shows, interactive seat maps, holds and tickets."},
    {"name": "Admin", "description": "Control-room metrics, bookings and payments."},
]

app = FastAPI(
    title="EventFlow API",
    version=__version__,
    description=(
        "Event ticket booking API. Public discovery is authenticated; event management is "
        "restricted to admins; bookings are scoped to the signed-in user."
    ),
    openapi_tags=TAGS,
)
app.add_middleware(CORSMiddleware, allow_origins=CORS_ORIGINS, allow_credentials=True, allow_methods=["*"], allow_headers=["*"])


@app.middleware("http")
async def request_context(request: Request, call_next):
    """Attach a request id, security headers and a timing log line to every response."""
    request_id = request.headers.get("X-Request-ID") or uuid.uuid4().hex
    started = time.perf_counter()
    response = await call_next(request)
    duration_ms = round((time.perf_counter() - started) * 1000, 2)
    response.headers["X-Request-ID"] = request_id
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Referrer-Policy"] = "no-referrer"
    logger.info(
        "request method=%s path=%s status=%s duration_ms=%s request_id=%s",
        request.method, request.url.path, response.status_code, duration_ms, request_id,
    )
    return response


app.include_router(operations.router)
app.include_router(auth.router)
app.include_router(events.router)
app.include_router(bookings.router)
app.include_router(seating.router)
app.include_router(admin.router)

# Production image: FastAPI serves the built React app from the same origin.
STATIC_DIR = Path(__file__).resolve().parent.parent / "static"
SERVE_STATIC = os.getenv("SERVE_STATIC", "1") == "1"
if SERVE_STATIC and STATIC_DIR.exists():
    assets_dir = STATIC_DIR / "assets"
    if assets_dir.exists():
        app.mount("/assets", StaticFiles(directory=assets_dir), name="assets")

    @app.get("/{full_path:path}", include_in_schema=False)
    def spa(full_path: str):
        if full_path.startswith("api/"):
            raise HTTPException(status_code=404, detail="Not found")
        target = STATIC_DIR / full_path
        if full_path and target.is_file():
            return FileResponse(target)
        return FileResponse(STATIC_DIR / "index.html")
