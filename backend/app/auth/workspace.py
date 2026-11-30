"""Anonymous browser workspaces: who owns an assessment, without accounts or passwords.

The frontend creates a random id once per browser and sends it as the `X-Workspace-Id` header.
The backend never stores that id: it keeps a SHA-256 digest, so a shared result (which carries the
owner's user id) cannot be used to read the owner's history. Anyone holding a result link can view
it (ids are random UUIDs); history lists only the caller's own workspace.
"""

import hashlib
import logging
import re

from fastapi import Header

from app.models.common import CurrentUser

logger = logging.getLogger(__name__)

WORKSPACE_HEADER = "X-Workspace-Id"
WORKSPACE_ID_PATTERN = re.compile(r"^[A-Za-z0-9_-]{8,64}$")
ANONYMOUS_USER_ID = "anonymous"


def workspace_user_id(workspace_id: str) -> str:
    """The stored user id for a workspace: a digest, never the raw id."""
    digest = hashlib.sha256(workspace_id.encode("utf-8")).hexdigest()
    return f"ws-{digest[:40]}"


def get_current_user(x_workspace_id: str | None = Header(default=None)) -> CurrentUser:
    """FastAPI dependency: the caller's workspace, or a shared anonymous one when no valid id is sent."""
    if x_workspace_id is None or not WORKSPACE_ID_PATTERN.match(x_workspace_id):
        if x_workspace_id is not None:
            logger.info("Ignoring malformed workspace id header")
        return CurrentUser(user_id=ANONYMOUS_USER_ID, name="Guest", auth_mode="anonymous")
    return CurrentUser(user_id=workspace_user_id(x_workspace_id), name="You", auth_mode="workspace")
