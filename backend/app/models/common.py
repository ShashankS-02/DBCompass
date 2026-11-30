"""Response models shared across the API."""

from typing import Literal

from pydantic import BaseModel


class HealthResponse(BaseModel):
    """Liveness and dependency status returned by GET /api/health."""

    status: Literal["ok"]
    version: str
    database: Literal["ok", "unavailable"]
    storage: str = "sqlite"  # postgresql | sqlite | sqlite-ephemeral


class CurrentUser(BaseModel):
    """The caller: an anonymous browser workspace (see app/auth/workspace.py)."""

    user_id: str
    name: str
    email: str | None = None
    roles: list[str] = []
    auth_mode: Literal["workspace", "anonymous"]
