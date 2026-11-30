"""Application settings loaded from environment variables."""

import os
from functools import lru_cache
from pathlib import Path

from pydantic import AliasChoices, Field
from pydantic_settings import BaseSettings, SettingsConfigDict

APP_VERSION = "2.0.0"
REPO_ROOT = Path(__file__).resolve().parents[2]
DEFAULT_SQLITE_URL = "sqlite:///./dbcompass.db"


class Settings(BaseSettings):
    """All runtime configuration. Values come from env vars or a local .env file."""

    model_config = SettingsConfigDict(env_file=(REPO_ROOT / ".env", ".env"), extra="ignore", env_ignore_empty=True)

    admin_api_token: str = ""  # enables POST /api/pricing/refresh/{csp} when sent as X-Admin-Token
    # DATABASE_URL, or the names hosted PostgreSQL integrations set (Vercel Postgres / Neon, Supabase).
    database_url: str = Field(
        default=DEFAULT_SQLITE_URL,
        validation_alias=AliasChoices("DATABASE_URL", "POSTGRES_URL", "NEON_DATABASE_URL", "STORAGE_DATABASE_URL", "STORAGE_URL", "SUPABASE_DB_URL"),
    )
    log_level: str = "INFO"
    cors_origins: str = "http://localhost:5173"
    knowledge_base_dir: Path = REPO_ROOT / "knowledge_base"
    docs_dir: Path = REPO_ROOT / "docs"  # Help guides are read from here (M11)

    gcp_billing_api_key: str = ""
    gcp_service_account_file: str = ""

    # Optional LLM for plain-English explanations. Any OpenAI-compatible API...
    llm_api_key: str = ""
    llm_base_url: str = ""  # blank = api.openai.com
    llm_model: str = ""
    # ...or Azure OpenAI.
    azure_openai_endpoint: str = ""
    azure_openai_api_key: str = ""
    azure_openai_deployment: str = ""
    azure_openai_api_version: str = ""

    @property
    def sqlalchemy_database_url(self) -> str:
        """DATABASE_URL in the form SQLAlchemy expects.

        Hosted PostgreSQL providers hand out `postgres://` or `postgresql://` URLs; SQLAlchemy needs
        the psycopg 3 driver named. On serverless hosts with a read-only file system and no
        DATABASE_URL, SQLite falls back to /tmp (data then lasts only as long as the instance).
        """
        url = self.database_url
        if url.startswith("postgres://"):
            url = "postgresql+psycopg://" + url[len("postgres://") :]
        elif url.startswith("postgresql://"):
            url = "postgresql+psycopg://" + url[len("postgresql://") :]
        if url == DEFAULT_SQLITE_URL and os.environ.get("VERCEL"):
            url = "sqlite:////tmp/dbcompass.db"
        return url

    @property
    def storage_kind(self) -> str:
        """ "postgresql", "sqlite", or "sqlite-ephemeral" (serverless /tmp fallback), for the health check."""
        url = self.sqlalchemy_database_url
        if url.startswith("postgresql"):
            return "postgresql"
        if url.startswith("sqlite:////tmp/"):
            return "sqlite-ephemeral"
        return "sqlite"

    @property
    def cors_origin_list(self) -> list[str]:
        """Return CORS origins as a list, split from the comma-separated env value."""
        origins = []
        for origin in self.cors_origins.split(","):
            stripped_origin = origin.strip()
            if stripped_origin:
                origins.append(stripped_origin)
        return origins


@lru_cache
def get_settings() -> Settings:
    """Return the cached settings instance."""
    return Settings()
