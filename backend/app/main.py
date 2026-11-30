"""FastAPI application entry point."""

import logging
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.gzip import GZipMiddleware

from app.api import (
    routes_assessment,
    routes_catalog,
    routes_explain,
    routes_export,
    routes_health,
    routes_help,
    routes_intake,
    routes_migration,
    routes_pricing,
    routes_questions,
)
from app.config import APP_VERSION, get_settings
from app.db.session import init_db

logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncIterator[None]:
    """Create tables on startup."""
    init_db()
    yield


def create_app() -> FastAPI:
    """Build the FastAPI app with middleware and routers."""
    settings = get_settings()
    logging.basicConfig(
        level=settings.log_level,
        format="%(asctime)s %(levelname)s %(name)s: %(message)s",
    )

    app = FastAPI(
        title="DBCompass API",
        version=APP_VERSION,
        description="Recommends databases, cloud services, sizing and cost for an application, and plans migrations.",
        lifespan=lifespan,
        docs_url="/api/docs",
        redoc_url="/api/redoc",
        openapi_url="/api/openapi.json",
    )
    app.add_middleware(GZipMiddleware, minimum_size=1024)
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origin_list,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )
    app.include_router(routes_health.router, prefix="/api")
    app.include_router(routes_help.router, prefix="/api")
    app.include_router(routes_catalog.router, prefix="/api")
    app.include_router(routes_questions.router, prefix="/api")
    app.include_router(routes_assessment.router, prefix="/api")
    app.include_router(routes_pricing.router, prefix="/api")
    app.include_router(routes_migration.router, prefix="/api")
    app.include_router(routes_explain.router, prefix="/api")
    app.include_router(routes_export.router, prefix="/api")
    app.include_router(routes_intake.router, prefix="/api")
    return app


app = create_app()
