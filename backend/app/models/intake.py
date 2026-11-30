"""Guided intake models (M8/M9): engine catalog, special-case services, per-engine feature checklist and readiness."""

from datetime import date
from typing import Literal

from pydantic import BaseModel, ConfigDict

from app.models.knowledge import Condition, SpecialCase


class StrictModel(BaseModel):
    model_config = ConfigDict(extra="forbid")


# ---------- knowledge_base/engines.yaml ----------

SupportStatus = Literal["mainstream", "supported", "legacy"]


class SupportedEngine(StrictModel):
    status: SupportStatus
    label: str
    note: str | None = None


class SpecialCaseRule(StrictModel):
    """When a special-purpose service (caching, search, analytics) may be the primary store."""

    label: str
    description: str
    primary_when: list[Condition] = []


class EngineCatalogConfig(StrictModel):
    """Which engines DBCompass recommends as targets, and which special-purpose services the catalog keeps."""

    version: int
    last_verified: date
    statuses: dict[SupportStatus, str]
    engines: dict[str, SupportedEngine]
    special_cases: dict[SpecialCase, SpecialCaseRule]

    def status_of(self, engine: str) -> SupportStatus | None:
        """Support status for an engine id; None for engines not on the list."""
        entry = self.engines.get(engine)
        if entry is None:
            return None
        return entry.status

    def is_target_supported(self, engine: str) -> bool:
        """True when the engine is offered as a target (mainstream or supported)."""
        return self.status_of(engine) in ("mainstream", "supported")


# ---------- knowledge_base/engine_features.yaml ----------


class EngineFeature(StrictModel):
    feature: str
    label: str
    how_to_check: str


class DiscoveryQuery(StrictModel):
    """A metadata-only query for general facts about a database (size, version, load), shown in Help (M11)."""

    label: str
    query: str
    note: str | None = None


class EngineFeatureList(StrictModel):
    discovery_note: str | None = None
    discovery: list[DiscoveryQuery] = []
    features: list[EngineFeature]


class EngineFeaturesConfig(StrictModel):
    """Per-engine checklist with metadata-only discovery queries."""

    version: int
    last_verified: date
    sticky_features: list[str]
    engines: dict[str, EngineFeatureList]


# ---------- engine output ----------


ReadinessVerdict = Literal["ready", "needs_sme", "needs_partner", "unknown"]


class Readiness(BaseModel):
    """Can the team carry out the migration without outside help?"""

    verdict: ReadinessVerdict
    label: str
    reasons: list[str] = []
    actions: list[str] = []


# ---------- API ----------


class IntakeConfig(BaseModel):
    """Response of GET /api/intake: what the guided intake needs beyond the question catalog."""

    engine_catalog: EngineCatalogConfig
    engine_features: EngineFeaturesConfig
    commercial_engines: list[str]
