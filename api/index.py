"""Vercel serverless entry point: serves the FastAPI app from backend/app under /api."""

import sys
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(REPO_ROOT / "backend"))

from app.main import app  # noqa: E402  (path set up above)

__all__ = ["app"]
