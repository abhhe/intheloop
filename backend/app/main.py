import logging
import os
from contextlib import asynccontextmanager

from fastapi import Depends, FastAPI, Request, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.database import Base, SessionLocal, engine, ensure_schema_updates, get_db
from app.routers import agent, auth, dashboard, discover, identity, jobs, learn, opportunities, profile, projects, roadmap
from app.services.seed_service import seed_demo_catalog

logger = logging.getLogger("careeros")
logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(name)s: %(message)s")

settings = get_settings()


@asynccontextmanager
async def lifespan(_app: FastAPI):
    try:
        Base.metadata.create_all(bind=engine)
        ensure_schema_updates()
        db = SessionLocal()
        try:
            seed_demo_catalog(db)
        finally:
            db.close()
        logger.info("Database schema and catalog initialization completed.")
    except Exception as exc:
        logger.error("Database initialization failed during startup: %s", type(exc).__name__)
    yield


app = FastAPI(
    title=settings.APP_NAME,
    version=settings.APP_VERSION,
    description="Backend API for CareerOS – AI-Powered Career Operating System",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type"],
)


@app.exception_handler(Exception)
async def global_exception_handler(_request: Request, _exc: Exception):
    """Prevent internal database or stack trace leakage to clients."""
    return JSONResponse(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        content={"detail": "An unexpected server error occurred. Please try again later."},
    )


@app.get("/health", tags=["Health"])
def health_check(db: Session = Depends(get_db)):
    try:
        db.execute(text("SELECT 1"))
        return {
            "status": "ok",
            "database": "connected",
            "service": settings.APP_NAME,
            "version": settings.APP_VERSION,
        }
    except Exception as exc:
        logger.error("Health check failed database ping: %s", type(exc).__name__)
        return JSONResponse(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            content={
                "status": "degraded",
                "database": "unavailable",
                "service": settings.APP_NAME,
                "version": settings.APP_VERSION,
            },
        )


app.include_router(auth.router)
app.include_router(profile.router)
app.include_router(dashboard.router)
app.include_router(discover.router)
app.include_router(roadmap.router)
app.include_router(learn.router)
app.include_router(opportunities.router)
app.include_router(projects.router)
app.include_router(identity.router)
app.include_router(jobs.router)
app.include_router(agent.router)


if __name__ == "__main__":
    import uvicorn

    port = int(os.environ.get("X_ZOHO_CATALYST_LISTEN_PORT", os.environ.get("PORT", 9000)))
    logger.info("Starting CareerOS API on 0.0.0.0:%s", port)
    uvicorn.run(app, host="0.0.0.0", port=port)
