"""Display currency models (knowledge_base/currencies.yaml)."""

from datetime import date

from pydantic import BaseModel, ConfigDict, Field


class CurrencyInfo(BaseModel):
    """One display currency and its indicative rate against the US dollar."""

    model_config = ConfigDict(extra="forbid")

    label: str
    symbol: str
    per_usd: float = Field(gt=0)
    locale: str


class CurrencyConfig(BaseModel):
    """Contents of knowledge_base/currencies.yaml."""

    model_config = ConfigDict(extra="forbid")

    version: int
    last_verified: date
    rate_date: date
    source_url: str
    currencies: dict[str, CurrencyInfo]

    def to_usd(self, amount: float, currency: str) -> float | None:
        """Convert an amount in `currency` to USD; None for an unknown currency."""
        info = self.currencies.get(currency)
        if info is None:
            return None
        return amount / info.per_usd

    def rates(self) -> dict[str, float]:
        """Units of each currency per 1 USD."""
        return {code: info.per_usd for code, info in self.currencies.items()}
