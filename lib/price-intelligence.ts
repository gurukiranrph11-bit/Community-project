import type { MandiPriceRow } from "@/lib/mandi-data";

export type PerishabilityTier = "high" | "medium" | "low";

export interface TargetAlertItem {
  crop: string;
  target_price_per_qtl: number;
  last_triggered_date?: string;
}

export type TrendDirection = "higher" | "lower" | "steady";

export interface PriceTrend7d15d {
  avg7d: number;
  avg15d: number;
  count7d: number;
  count15d: number;
  diffAmount: number;
  diffPct: number;
  direction: TrendDirection;
  anchorDate: string;
}

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const MAX_TARGET_PRICE_INR = 1_000_000;
const MAX_TARGET_ALERTS = 3;

const HIGH_PERISHABILITY_CROPS = new Set<string>([
  "tomato",
  "beans",
  "bunch beans",
  "chapparad avare",
  "cowpea(veg)",
  "alsandikai",
  "thogrikai",
  "green avare(w)",
  "green peas",
  "peas wet",
  "leafy vegetable",
  "coriander(leaves)",
  "ladies finger",
  "brinjal",
  "bitter gourd",
  "bottle gourd",
  "ridgeguard(tori)",
  "snakeguard",
  "thondekai",
  "seemebadnekai",
  "cucumbar(kheera)",
  "cucumber",
  "capsicum",
  "chilly capsicum",
  "green chilli",
  "cabbage",
  "cauliflower",
  "knool khol",
  "raddish",
  "radish",
  "drumstick",
  "ginger(green)",
  "banana",
  "grapes",
  "papaya",
  "guava",
  "karbuja(musk melon)",
  "water melon",
  "watermelon",
  "borehannu",
  "seetapal",
  "chikoos(sapota)",
  "chrysanthemum(loose)",
  "marigold(calcutta)",
  "rose(loose))",
  "rose(loose)",
  "tender coconut",
]);

const MEDIUM_PERISHABILITY_CROPS = new Set<string>([
  "onion",
  "potato",
  "carrot",
  "beetroot",
  "garlic",
  "sweet potato",
  "elephant yam(suran)/amorphophallus",
  "sweet pumpkin",
  "white pumpkin",
  "apple",
  "orange",
  "pomegranate",
  "mousambi(sweet lime)",
  "lime",
  "pineapple",
  "coconut",
]);

const LOW_PERISHABILITY_CROPS = new Set<string>([
  "rice",
  "paddy(common)",
  "ragi(finger millet)",
  "wheat",
  "maize",
  "jowar(sorghum)",
  "bajra(pearl millet/cumbu)",
  "foxtail millet(navane)",
  "same/savi",
  "red gram/arhar/tur(whole)",
  "red gram split/arhar dal/tur dal",
  "bengal gram(gram)(whole)",
  "bengal gram dal(chana dal)",
  "black gram(urd beans)(whole)",
  "black gram dal(urd dal)",
  "green gram(moong)(whole)",
  "green gram dal(moong dal)",
  "alasande gram",
  "avare dal",
  "chennangi dal",
  "cowpea(lobia/karamani)",
  "kulthi(horse gram)",
  "mataki",
  "soyabean",
  "ground nut seed",
  "sunflower/sunflower seed",
  "safflower",
  "mustard",
  "sesamum(sesame,gingelly,til)",
  "copra",
  "arecanut(betelnut/supari)",
  "cotton",
  "lint",
  "dry chillies",
  "dry grapes",
  "black pepper",
  "corriander seed",
  "methi seeds",
  "ginger(dry)",
  "turmeric",
  "tamarind fruit",
  "tamarind seed",
  "gur(jaggery)",
  "sugarcane",
]);

/**
 * Classifies a commodity into shelf-life tiers:
 * - "high": perishable vegetables, leafy greens, soft fruits, flowers (~1-3 days)
 * - "medium": root crops, onions, potatoes, hardy fruits (weeks)
 * - "low": storable grains, pulses, oilseeds, dry spices (months)
 */
export function classifyCropPerishability(
  commodity: string | null | undefined
): PerishabilityTier {
  if (typeof commodity !== "string") return "medium";
  const key = commodity.trim().toLowerCase();
  if (!key) return "medium";

  if (HIGH_PERISHABILITY_CROPS.has(key)) return "high";
  if (MEDIUM_PERISHABILITY_CROPS.has(key)) return "medium";
  if (LOW_PERISHABILITY_CROPS.has(key)) return "low";

  // Safe keyword fallbacks for newly synced AGMARKNET commodities
  if (
    key.includes("leaves") ||
    key.includes("leafy") ||
    key.includes("tomato") ||
    key.includes("bean") ||
    key.includes("gourd") ||
    key.includes("spinach") ||
    key.includes("green chilli") ||
    key.includes("flower") ||
    key.includes("(veg)") ||
    key.includes("(green)")
  ) {
    return "high";
  }

  if (
    key.includes("dry") ||
    key.includes("seed") ||
    key.includes("dal") ||
    key.includes("gram") ||
    key.includes("millet") ||
    key.includes("paddy") ||
    key.includes("rice") ||
    key.includes("wheat") ||
    key.includes("maize") ||
    key.includes("tur")
  ) {
    return "low";
  }

  return "medium";
}

function subtractDaysIso(isoDate: string, days: number): string {
  const [y, m, d] = isoDate.split("-").map((n) => Number.parseInt(n, 10));
  if (!y || !m || !d) return isoDate;
  const dt = new Date(Date.UTC(y, m - 1, d));
  dt.setUTCDate(dt.getUTCDate() - days);
  return dt.toISOString().slice(0, 10);
}

/**
 * Computes and compares ONLY 7-day vs 15-day average modal prices (no 30-day window).
 */
export function compute7dVs15dTrend(
  rows: MandiPriceRow[],
  crop: string,
  globalMaxDate?: string | null,
  variety?: string | null
): PriceTrend7d15d | null {
  const targetLower = crop.trim().toLowerCase();
  const targetVariety =
    variety && variety.trim() && variety.trim().toUpperCase() !== "ALL"
      ? variety.trim().toLowerCase()
      : "";

  const cropRows = rows.filter(
    (r) =>
      r.commodity.trim().toLowerCase() === targetLower &&
      (!targetVariety || r.variety.trim().toLowerCase() === targetVariety) &&
      typeof r.modalPrice === "number" &&
      Number.isFinite(r.modalPrice) &&
      r.modalPrice > 0 &&
      ISO_DATE_RE.test(r.arrivalDate)
  );
  if (cropRows.length === 0) return null;

  let maxCropDate = cropRows[0].arrivalDate;
  for (const row of cropRows) {
    if (row.arrivalDate > maxCropDate) maxCropDate = row.arrivalDate;
  }

  const anchorDate =
    globalMaxDate && ISO_DATE_RE.test(globalMaxDate) && globalMaxDate < maxCropDate
      ? globalMaxDate
      : maxCropDate;

  const cutoff7d = subtractDaysIso(anchorDate, 6);
  const cutoff15d = subtractDaysIso(anchorDate, 14);

  // Aggregate daily modal_price averages first so avg7d/avg15d match plotted chart points
  const dailyBuckets = new Map<string, { sum: number; count: number }>();
  for (const row of cropRows) {
    if (row.arrivalDate <= anchorDate && row.arrivalDate >= cutoff15d) {
      const prev = dailyBuckets.get(row.arrivalDate) ?? { sum: 0, count: 0 };
      prev.sum += row.modalPrice;
      prev.count += 1;
      dailyBuckets.set(row.arrivalDate, prev);
    }
  }

  let sum7 = 0;
  let count7 = 0;
  let sum15 = 0;
  let count15 = 0;

  for (const [date, bucket] of dailyBuckets.entries()) {
    const dayAvg = bucket.sum / bucket.count;
    sum15 += dayAvg;
    count15 += 1;
    if (date >= cutoff7d) {
      sum7 += dayAvg;
      count7 += 1;
    }
  }

  if (count7 === 0 || count15 === 0) return null;

  const avg7d = Math.round(sum7 / count7);
  const avg15d = Math.round(sum15 / count15);
  if (avg15d <= 0) return null;

  const diffAmount = avg7d - avg15d;
  const diffPct = ((avg7d - avg15d) / avg15d) * 100;

  let direction: TrendDirection = "steady";
  if (diffPct >= 1) direction = "higher";
  else if (diffPct <= -1) direction = "lower";

  return {
    avg7d,
    avg15d,
    count7d: count7,
    count15d: count15,
    diffAmount,
    diffPct,
    direction,
    anchorDate,
  };
}

export interface PriceTrendSeriesPoint {
  date: string;
  modalPrice: number;
}

export interface PriceTrendSeries {
  points: PriceTrendSeriesPoint[];
  distinctDays: number;
  hasLessThan15Days: boolean;
  latestPrice: number;
  avg7d: number;
  avg15d: number;
  diffAmount: number;
  diffPct: number;
  direction: TrendDirection;
  anchorDate: string;
  scope: "market" | "crop";
  variety: string;
}

export type SellHoldDecision =
  | "sell-now-perishable"
  | "sell-now"
  | "hold-wait"
  | "stable";

/**
 * Builds up to a 15-day daily modal price series (NO 30-day window) for a crop,
 * selected variety (or "ALL" averaged per date), and optional specific APMC market.
 * Current price, avg7d, avg15d, and every plotted point come from the EXACT same
 * filtered `modal_price` dataset (never mixing max_price or unfiltered varieties).
 */
export function build7d15dTrendSeries(
  rows: MandiPriceRow[],
  crop: string,
  options: {
    market?: string;
    variety?: string;
    globalMaxDate?: string | null;
  } = {}
): PriceTrendSeries | null {
  const targetCrop = crop.trim().toLowerCase();
  const targetMarket = options.market?.trim().toLowerCase() || "";
  const rawVariety = options.variety?.trim() || "ALL";
  const targetVariety =
    rawVariety && rawVariety.toUpperCase() !== "ALL"
      ? rawVariety.toLowerCase()
      : "";

  const validCropRows = rows.filter(
    (r) =>
      r.commodity.trim().toLowerCase() === targetCrop &&
      (!targetVariety || r.variety.trim().toLowerCase() === targetVariety) &&
      typeof r.modalPrice === "number" &&
      Number.isFinite(r.modalPrice) &&
      r.modalPrice > 0 &&
      ISO_DATE_RE.test(r.arrivalDate)
  );
  if (validCropRows.length === 0) return null;

  const marketRows = targetMarket
    ? validCropRows.filter(
        (r) => r.market.trim().toLowerCase() === targetMarket
      )
    : [];

  // Use market-specific rows when available; if sparse (< 2 dates), fall back to crop+variety-wide history
  const distinctMarketDates = new Set(marketRows.map((r) => r.arrivalDate));
  const useMarketScope = marketRows.length > 0 && distinctMarketDates.size >= 2;
  const pool = useMarketScope ? marketRows : validCropRows;

  let maxPoolDate = pool[0].arrivalDate;
  for (const row of pool) {
    if (row.arrivalDate > maxPoolDate) maxPoolDate = row.arrivalDate;
  }
  const anchorDate =
    options.globalMaxDate &&
    ISO_DATE_RE.test(options.globalMaxDate) &&
    options.globalMaxDate < maxPoolDate
      ? options.globalMaxDate
      : maxPoolDate;

  const cutoff7d = subtractDaysIso(anchorDate, 6);
  const cutoff15d = subtractDaysIso(anchorDate, 14);

  // Group daily average modal price within the 15-day window
  const dailyBuckets = new Map<string, { sum: number; count: number }>();

  for (const row of pool) {
    if (row.arrivalDate > anchorDate || row.arrivalDate < cutoff15d) continue;
    const prev = dailyBuckets.get(row.arrivalDate) ?? { sum: 0, count: 0 };
    prev.sum += row.modalPrice;
    prev.count += 1;
    dailyBuckets.set(row.arrivalDate, prev);
  }

  // If the 15-day window had zero rows, keep whatever historical points exist so chart stays visible
  if (dailyBuckets.size === 0) {
    for (const row of pool) {
      const prev = dailyBuckets.get(row.arrivalDate) ?? { sum: 0, count: 0 };
      prev.sum += row.modalPrice;
      prev.count += 1;
      dailyBuckets.set(row.arrivalDate, prev);
    }
  }

  const points: PriceTrendSeriesPoint[] = Array.from(dailyBuckets.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, bucket]) => ({
      date,
      modalPrice: Math.round(bucket.sum / bucket.count),
    }));

  if (points.length === 0) return null;

  // Compute avg7d and avg15d directly from the exact plotted daily points
  const points7d = points.filter((p) => p.date >= cutoff7d);
  const active7dPoints =
    points7d.length > 0 ? points7d : points.slice(-Math.min(7, points.length));

  const sum15 = points.reduce((acc, p) => acc + p.modalPrice, 0);
  const sum7 = active7dPoints.reduce((acc, p) => acc + p.modalPrice, 0);

  const avg15d = Math.round(sum15 / points.length);
  const avg7d = Math.round(sum7 / active7dPoints.length);
  if (avg15d <= 0) return null;

  const latestPrice = points[points.length - 1].modalPrice;
  const diffAmount = avg7d - avg15d;
  const diffPct = ((avg7d - avg15d) / avg15d) * 100;

  let direction: TrendDirection = "steady";
  if (diffPct >= 1) direction = "higher";
  else if (diffPct <= -1) direction = "lower";

  return {
    points,
    distinctDays: points.length,
    hasLessThan15Days: points.length < 15,
    latestPrice,
    avg7d,
    avg15d,
    diffAmount,
    diffPct,
    direction,
    anchorDate,
    scope: useMarketScope ? "market" : "crop",
    variety: targetVariety ? rawVariety : "ALL",
  };
}

/**
 * Pure Sell vs Hold recommendation respecting the perishability spoilage guard.
 * High-perishability crops NEVER recommend holding or waiting.
 */
export function getSellHoldRecommendation(
  perishability: PerishabilityTier,
  direction: TrendDirection | null
): SellHoldDecision {
  if (perishability === "high") return "sell-now-perishable";
  if (direction === "higher") return "sell-now";
  if (direction === "lower") return "hold-wait";
  return "stable";
}

/**
 * Sanitizes a user's optional target_alerts JSONB array.
 * Keeps at most 3 valid positive-price entries deduplicated by crop name.
 */
export function sanitizeTargetAlerts(raw: unknown): TargetAlertItem[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const out: TargetAlertItem[] = [];

  for (const entry of raw) {
    if (!entry || typeof entry !== "object") continue;
    const rec = entry as Record<string, unknown>;
    const rawCrop = typeof rec.crop === "string" ? rec.crop.trim() : "";
    const cropKey = rawCrop.toLowerCase();
    const rawPrice =
      typeof rec.target_price_per_qtl === "number"
        ? rec.target_price_per_qtl
        : typeof rec.target_price_per_qtl === "string"
          ? Number.parseFloat(rec.target_price_per_qtl)
          : Number.NaN;

    if (
      !rawCrop ||
      rawCrop.length > 80 ||
      seen.has(cropKey) ||
      !Number.isFinite(rawPrice) ||
      rawPrice <= 0 ||
      rawPrice > MAX_TARGET_PRICE_INR
    ) {
      continue;
    }

    const item: TargetAlertItem = {
      crop: rawCrop.replace(/[\r\n\t]+/g, " "),
      target_price_per_qtl: Math.round(rawPrice * 100) / 100,
    };

    if (
      typeof rec.last_triggered_date === "string" &&
      ISO_DATE_RE.test(rec.last_triggered_date.trim().slice(0, 10))
    ) {
      item.last_triggered_date = rec.last_triggered_date.trim().slice(0, 10);
    }

    seen.add(cropKey);
    out.push(item);
    if (out.length >= MAX_TARGET_ALERTS) break;
  }

  return out;
}
