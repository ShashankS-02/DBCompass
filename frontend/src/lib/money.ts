/** Money formatting. Every price arrives in USD; `rates` converts for display (units per 1 USD). */

export type Currency = string;
export type Rates = Record<string, number>;

export const CURRENCY_LABELS: Record<string, string> = {
  usd: "US dollar",
  eur: "Euro",
  gbp: "British pound",
  inr: "Indian rupee",
  jpy: "Japanese yen",
  aud: "Australian dollar",
  cad: "Canadian dollar",
  sgd: "Singapore dollar",
};

function converted(usd: number, currency: Currency, rates: Rates): { amount: number; code: string } {
  const rate = rates[currency];
  if (currency === "usd" || !rate) {
    return { amount: usd, code: "USD" };
  }
  return { amount: usd * rate, code: currency.toUpperCase() };
}

/** A whole-bill figure: cents only for small amounts. */
export function formatMoney(usd: number, currency: Currency, rates: Rates): string {
  const { amount, code } = converted(usd, currency, rates);
  const digits = Math.abs(amount) < 100 ? 2 : 0;
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: code,
    maximumFractionDigits: digits,
    minimumFractionDigits: 0,
  }).format(amount);
}

/** A unit price: enough decimals that quantity × price visibly matches the line total. */
export function formatUnitPrice(usd: number, currency: Currency, rates: Rates): string {
  const { amount, code } = converted(usd, currency, rates);
  const digits = Math.abs(amount) < 1 ? 5 : Math.abs(amount) < 10 ? 4 : 2;
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: code,
    maximumFractionDigits: digits,
    minimumFractionDigits: 0,
  }).format(amount);
}

/** Compact figure for charts and badges, e.g. $12.4K. */
export function formatCompact(usd: number, currency: Currency, rates: Rates): string {
  const { amount, code } = converted(usd, currency, rates);
  return new Intl.NumberFormat("en-US", { style: "currency", currency: code, notation: "compact", maximumFractionDigits: 1 }).format(
    amount,
  );
}
