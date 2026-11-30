"""Display names for engines and services, shared by results, costs, baselines and requests."""

from app.knowledge.loader import KnowledgeBundle
from app.models.knowledge import ServiceEntry


def engine_label(engine: str, knowledge: KnowledgeBundle) -> str:
    """The catalog label for an engine, falling back to the id."""
    if knowledge.engine_catalog is not None:
        entry = knowledge.engine_catalog.engines.get(engine)
        if entry is not None:
            return entry.label
    return engine


def service_display_name(service: ServiceEntry, engine: str, knowledge: KnowledgeBundle) -> str:
    """Title for a service running one engine: self-managed hosts name the engine, managed services keep their name."""
    if service.host_label is None:
        return service.name
    return f"{engine_label(engine, knowledge)} on {service.host_label} (self-managed)"
