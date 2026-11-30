import { describe, expect, it } from "vitest";
import { formatCompact, formatMoney, formatUnitPrice } from "./money";

const RATES = { usd: 1, eur: 0.92, inr: 84.5, jpy: 151 };

describe("formatMoney", () => {
  it("formats US dollars with cents only for small amounts", () => {
    expect(formatMoney(12.5, "usd", RATES)).toBe("$12.5");
    expect(formatMoney(3774.4, "usd", RATES)).toBe("$3,774");
  });

  it("converts with the given rate", () => {
    expect(formatMoney(1000, "eur", RATES)).toBe("€920");
    expect(formatMoney(1000, "inr", RATES)).toBe("₹84,500");
  });

  it("falls back to USD when a rate is missing", () => {
    expect(formatMoney(250, "gbp", RATES)).toBe("$250");
  });
});

describe("formatUnitPrice", () => {
  it("keeps enough decimals for tiny unit prices", () => {
    expect(formatUnitPrice(0.000115, "usd", RATES)).toBe("$0.00012");
    expect(formatUnitPrice(0.5, "usd", RATES)).toBe("$0.5");
  });
});

describe("formatCompact", () => {
  it("abbreviates large figures", () => {
    expect(formatCompact(12_400, "usd", RATES)).toBe("$12.4K");
  });
});
