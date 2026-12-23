export type VolatilityLevel = "low" | "medium" | "high";

export interface MarketVolatilityResult {
  level: VolatilityLevel;
  spreadPct: number;
}

/**
 * Computes wholesale price volatility from a mandi row's min, max, and modal prices:
 *   spreadPct = ((max_price - min_price) / modal_price) * 100
 *
 * Returns null if values are missing, non-finite, inverted, or modalPrice <= 0.
 */
export function computeMarketVolatility(
  minPrice: number | null | undefined,
  maxPrice: number | null | undefined,
  modalPrice: number | null | undefined
): MarketVolatilityResult | null {
  if (
    typeof minPrice !== "number" ||
    typeof maxPrice !== "number" ||
    typeof modalPrice !== "number" ||
    !Number.isFinite(minPrice) ||
    !Number.isFinite(maxPrice) ||
    !Number.isFinite(modalPrice) ||
    modalPrice <= 0 ||
    minPrice < 0 ||
    maxPrice < 0 ||
    maxPrice < minPrice
  ) {
    return null;
  }

  const spreadPct = ((maxPrice - minPrice) / modalPrice) * 100;
  if (!Number.isFinite(spreadPct)) return null;

  let level: VolatilityLevel;
  if (spreadPct < 15) {
    level = "low";
  } else if (spreadPct <= 30) {
    level = "medium";
  } else {
    level = "high";
  }

  return { level, spreadPct };
}
