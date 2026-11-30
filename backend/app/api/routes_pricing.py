"""Price snapshot status and (admin-only) live Azure refresh."""

import logging
import secrets

import httpx
from fastapi import APIRouter, Depends, Header, HTTPException, status
from pydantic import BaseModel

from app.auth.workspace import get_current_user
from app.config import Settings, get_settings
from app.knowledge.loader import get_currency_config, get_price_index, get_pricing_config
from app.models.common import CurrentUser
from app.pricing.price_cache import write_snapshot
from app.pricing.snapshot import build_snapshot

logger = logging.getLogger(__name__)

router = APIRouter(tags=["pricing"])

LIVE_REFRESH_CSPS = ("azure",)  # AWS (large CSVs) and GCP (API key) refresh via the CLI


class CspPricingStatus(BaseModel):
    """Snapshot state for one CSP."""

    csp: str
    fetched_at: str | None
    regions: list[str]
    price_count: int
    unmatched: list[str]


class PricingStatus(BaseModel):
    """Response of GET /api/pricing/status."""

    snapshots: list[CspPricingStatus]
    priced_services: int
    not_priced_services: int
    currency_rates: dict[str, float]
    rates_as_of: str


@router.get("/pricing/status", response_model=PricingStatus)
def pricing_status(current_user: CurrentUser = Depends(get_current_user)) -> PricingStatus:
    """Which price snapshots exist, how fresh they are, and coverage."""
    index = get_price_index()
    config = get_pricing_config()
    snapshots = []
    for csp in ("aws", "azure", "gcp"):
        snapshot = index.snapshots.get(csp)
        snapshots.append(
            CspPricingStatus(
                csp=csp,
                fetched_at=snapshot.fetched_at.isoformat() if snapshot else None,
                regions=snapshot.regions if snapshot else [],
                price_count=len(snapshot.prices) if snapshot else 0,
                unmatched=snapshot.unmatched if snapshot else [],
            )
        )
    currencies = get_currency_config()
    return PricingStatus(
        snapshots=snapshots,
        priced_services=len(config.services),
        not_priced_services=len(config.not_priced),
        currency_rates=currencies.rates(),
        rates_as_of=currencies.rate_date.isoformat(),
    )


@router.post("/pricing/refresh/{csp}", response_model=CspPricingStatus)
def refresh_prices(
    csp: str,
    x_admin_token: str | None = Header(default=None),
    settings: Settings = Depends(get_settings),
) -> CspPricingStatus:
    """Fetch live prices for a CSP and replace its snapshot. Needs ADMIN_API_TOKEN; Azure only."""
    if not settings.admin_api_token or x_admin_token is None or not secrets.compare_digest(x_admin_token, settings.admin_api_token):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Admin token required")
    if csp not in LIVE_REFRESH_CSPS:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Only Azure refreshes live; use the CLI for AWS and GCP")
    try:
        snapshot = build_snapshot(csp)
    except httpx.HTTPError as error:
        logger.error("Price refresh for %s failed: %s", csp, error)
        raise HTTPException(status_code=status.HTTP_502_BAD_GATEWAY, detail="Price list could not be fetched") from error
    write_snapshot(settings.knowledge_base_dir, snapshot)
    get_price_index.cache_clear()
    logger.info("Refreshed %s prices: %d prices", csp, len(snapshot.prices))
    return CspPricingStatus(
        csp=csp,
        fetched_at=snapshot.fetched_at.isoformat(),
        regions=snapshot.regions,
        price_count=len(snapshot.prices),
        unmatched=snapshot.unmatched,
    )
