"""Tests for GET /api/health."""

from fastapi.testclient import TestClient

from app.config import APP_VERSION


def test_health_reports_ok_and_database_reachable(client: TestClient) -> None:
    response = client.get("/api/health")

    assert response.status_code == 200
    assert response.json() == {"status": "ok", "version": APP_VERSION, "database": "ok", "storage": "sqlite"}


def test_health_needs_no_workspace(client: TestClient) -> None:
    response = client.get("/api/health")

    assert response.status_code == 200


def test_hosted_postgres_variable_names_are_accepted(monkeypatch) -> None:
    from app.config import Settings

    monkeypatch.delenv("DATABASE_URL", raising=False)
    monkeypatch.setenv("POSTGRES_URL", "postgres://user:secret@db.example.com/app?sslmode=require")
    settings = Settings(_env_file=None)

    assert settings.sqlalchemy_database_url == "postgresql+psycopg://user:secret@db.example.com/app?sslmode=require"
    assert settings.storage_kind == "postgresql"


def test_serverless_without_database_falls_back_to_tmp(monkeypatch) -> None:
    from app.config import Settings

    for name in ("DATABASE_URL", "POSTGRES_URL"):
        monkeypatch.delenv(name, raising=False)
    monkeypatch.setenv("VERCEL", "1")
    settings = Settings(_env_file=None)

    assert settings.storage_kind == "sqlite-ephemeral"
