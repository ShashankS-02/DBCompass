"""Public catalog models: sample scenarios and the service catalog summary."""

from datetime import date
from typing import Any

from pydantic import BaseModel, ConfigDict, Field

from app.models.knowledge import Supports


class Sample(BaseModel):
    """One ready-made scenario that runs a normal assessment in one click."""

    model_config = ConfigDict(extra="forbid")

    id: str
    title: str
    tagline: str
    icon: str
    tags: list[str] = []
    migrating: bool = False
    answers: dict[str, Any]
    priorities: dict[str, int] = {}


class SampleSet(BaseModel):
    """Contents of knowledge_base/samples.yaml."""

    model_config = ConfigDict(extra="forbid")

    version: int
    last_verified: date
    samples: list[Sample] = Field(min_length=1)


class CatalogService(BaseModel):
    """What the Explore page shows for one service (no pricing internals)."""

    id: str
    csp: str
    name: str
    family: str
    secondary_families: list[str]
    engines: list[str]
    deployment: str
    special_case: str | None
    max_storage_gb: float | None
    horizontal_write_scaling: bool
    read_replicas_max: int
    multi_az: bool
    multi_region: str
    best_sla_percent: float | None
    latency_class: str
    supports: Supports
    compliance: list[str]
    proprietary_lock_in: str
    ops_complexity: str
    region_count: int
    good_for: list[str]
    avoid_when: list[str]
    source_url: str
    last_verified: date


class CatalogStats(BaseModel):
    """Headline numbers for the landing page, counted from the knowledge base."""

    services: int
    engines: int
    clouds: int
    regions: int
    rules: int
    questions: int
    priced_services: int
    prices: int


class CatalogResponse(BaseModel):
    """Response of GET /api/catalog."""

    stats: CatalogStats
    services: list[CatalogService]
