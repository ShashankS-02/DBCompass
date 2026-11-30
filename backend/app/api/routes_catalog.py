"""Public, read-only catalog endpoints: sample scenarios and the database service catalog."""

from fastapi import APIRouter, Depends

from app.knowledge.loader import KnowledgeBundle, get_knowledge, get_samples
from app.models.catalog import CatalogResponse, CatalogService, CatalogStats, Sample, SampleSet
from app.models.knowledge import ServiceEntry

router = APIRouter(tags=["catalog"])


def catalog_entry(service: ServiceEntry) -> CatalogService:
    """The public summary of one knowledge base service entry."""
    return CatalogService(
        id=service.id,
        csp=service.csp,
        name=service.name,
        family=service.family,
        secondary_families=list(service.secondary_families),
        engines=list(service.engines),
        deployment=service.deployment,
        special_case=service.special_case,
        max_storage_gb=service.max_storage_gb,
        horizontal_write_scaling=service.horizontal_write_scaling,
        read_replicas_max=service.read_replicas_max,
        multi_az=service.multi_az,
        multi_region=service.multi_region,
        best_sla_percent=service.best_sla_percent,
        latency_class=service.latency_class,
        supports=service.supports,
        compliance=list(service.compliance),
        proprietary_lock_in=service.proprietary_lock_in,
        ops_complexity=service.ops_complexity,
        region_count=len(service.regions),
        good_for=list(service.good_for),
        avoid_when=list(service.avoid_when),
        source_url=service.source_url,
        last_verified=service.last_verified,
    )


def catalog_stats(knowledge: KnowledgeBundle) -> CatalogStats:
    """Headline counts for the landing page."""
    engines: set[str] = set()
    regions: set[str] = set()
    clouds: set[str] = set()
    for service in knowledge.services:
        engines.update(service.engines)
        regions.update(f"{service.csp}:{region}" for region in service.regions)
        clouds.add(service.csp)
    price_count = 0
    for snapshot in knowledge.prices.snapshots.values():
        price_count += len(snapshot.prices)
    return CatalogStats(
        services=len(knowledge.services),
        engines=len(engines),
        clouds=len(clouds),
        regions=len(regions),
        rules=len(knowledge.rules.rules),
        questions=len(knowledge.catalog.questions_by_id()),
        priced_services=len(knowledge.pricing.services),
        prices=price_count,
    )


@router.get("/catalog", response_model=CatalogResponse)
def catalog(knowledge: KnowledgeBundle = Depends(get_knowledge)) -> CatalogResponse:
    """Every database service DBCompass can recommend, with headline knowledge base counts."""
    services = sorted(knowledge.services, key=lambda service: (service.csp, service.name))
    entries = [catalog_entry(service) for service in services]
    return CatalogResponse(stats=catalog_stats(knowledge), services=entries)


@router.get("/samples", response_model=list[Sample])
def samples(sample_set: SampleSet = Depends(get_samples)) -> list[Sample]:
    """Ready-made scenarios the home page can run in one click."""
    return sample_set.samples
