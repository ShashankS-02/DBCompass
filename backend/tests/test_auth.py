"""Tests for GET /api/me and anonymous browser workspaces."""

from fastapi.testclient import TestClient

from app.auth.workspace import WORKSPACE_HEADER, workspace_user_id

WORKSPACE_ID = "0f4c2a8e-5b8d-4c1e-9a77-3f0d2b6e9c11"


def test_no_header_is_the_shared_anonymous_workspace(client: TestClient) -> None:
    body = client.get("/api/me").json()

    assert body["auth_mode"] == "anonymous"
    assert body["user_id"] == "anonymous"


def test_workspace_header_maps_to_a_digest_not_the_raw_id(client: TestClient) -> None:
    body = client.get("/api/me", headers={WORKSPACE_HEADER: WORKSPACE_ID}).json()

    assert body["auth_mode"] == "workspace"
    assert body["user_id"] == workspace_user_id(WORKSPACE_ID)
    assert WORKSPACE_ID not in body["user_id"]


def test_malformed_workspace_id_falls_back_to_anonymous(client: TestClient) -> None:
    body = client.get("/api/me", headers={WORKSPACE_HEADER: "bad id!"}).json()

    assert body["user_id"] == "anonymous"


def test_workspace_digest_is_stable_and_distinct() -> None:
    assert workspace_user_id(WORKSPACE_ID) == workspace_user_id(WORKSPACE_ID)
    assert workspace_user_id(WORKSPACE_ID) != workspace_user_id(WORKSPACE_ID + "x")
