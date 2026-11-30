"""Serves what the guided intake needs beyond the question catalog (M8)."""

from fastapi import APIRouter, Depends

from app.auth.workspace import get_current_user
from app.knowledge.loader import get_engine_catalog, get_engine_features, get_licensing_config
from app.models.common import CurrentUser
from app.models.intake import EngineCatalogConfig, EngineFeaturesConfig, IntakeConfig
from app.models.licensing import LicensingConfig

router = APIRouter(tags=["intake"])


@router.get("/intake", response_model=IntakeConfig)
def get_intake(
    engine_catalog: EngineCatalogConfig = Depends(get_engine_catalog),
    engine_features: EngineFeaturesConfig = Depends(get_engine_features),
    licensing: LicensingConfig = Depends(get_licensing_config),
    current_user: CurrentUser = Depends(get_current_user),
) -> IntakeConfig:
    """The engine catalog, the per-engine feature checklist and the licensed engines."""
    return IntakeConfig(
        engine_catalog=engine_catalog,
        engine_features=engine_features,
        commercial_engines=sorted(licensing.commercial_engines),
    )
