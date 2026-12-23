import { buildOriginMarketDistanceKey } from "@/lib/distanceEngine";
import { getSupabaseClient } from "@/lib/supabase";

export interface MandiPriceRow {
  arrivalDate: string;
  district: string;
  market: string;
  commodity: string;
  variety: string;
  minPrice: number;
  maxPrice: number;
  modalPrice: number;
}

export interface RankedMandiResult {
  rank: number;
  market: string;
  district: string;
  commodity: string;
  variety: string;
  arrivalDate: string;
  minPrice: number;
  maxPrice: number;
  modalPrice: number;
  distanceKm: number;
  isCustomDistance: boolean;
  grossRevenue: number;
  transportTotal: number;
  hamaliTotal: number;
  totalDeductions: number;
  transportPerQtl: number;
  hamaliPerQtl: number;
  deductionPerQtl: number;
  netPerQtl: number;
  totalNet: number;
}

/** Approximate road distance in km from Mandya town across Karnataka APMCs. */
export const MARKET_DISTANCES_KM: Record<string, number> = {
  "Mandya APMC": 0,
  "Maddur APMC": 25,
  "Srirangapattana APMC": 30,
  "Pandavapura APMC": 30,
  "Malavalli APMC": 50,
  "K.R. Pet APMC": 50,
  "Nagamangala APMC": 60,
  "Kunigal APMC": 85,
  "Channarayapatna APMC": 100,
  "Turvekere APMC": 105,
  "Hassan APMC": 110,
  "Gubbi APMC": 115,
  "Tiptur APMC": 125,
  "Tumakuru APMC": 130,
  "Belur APMC": 150,
  "Arasikere APMC": 160,
  "Huliyar APMC": 165,
  "Madhugiri APMC": 170,
  "Sira APMC": 180,
};

export const DEFAULT_FALLBACK_DISTANCE_KM = 95;
export const DEFAULT_RATE_PER_KM = 15;
export const DEFAULT_HAMALI_PER_QTL = 25;
export const DEFAULT_QUANTITY_QTL = 10;
export const FRESHNESS_WINDOW_DAYS = 10;

const SUPABASE_PAGE_SIZE = 1000;

function toIsoDate(value: unknown): string {
  const raw = String(value ?? "").trim();
  if (!raw) return "";
  return raw.slice(0, 10);
}

function subtractDaysIso(isoDate: string, days: number): string {
  const parts = isoDate.split("-").map((n) => Number.parseInt(n, 10));
  if (parts.length !== 3 || parts.some(Number.isNaN)) return isoDate;
  const dt = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2]));
  dt.setUTCDate(dt.getUTCDate() - days);
  return dt.toISOString().slice(0, 10);
}

/**
 * Parses a single CSV line handling quoted fields with commas.
 */
function parseCsvLine(line: string): string[] {
  const out: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      inQuotes = !inQuotes;
    } else if (ch === "," && !inQuotes) {
      out.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
  }
  out.push(current.trim());
  return out;
}

/**
 * Normalizes a Supabase mandi_prices row (supporting snake_case or Title Case columns).
 */
export function normalizeMandiRow(
  raw: Record<string, unknown>
): MandiPriceRow | null {
  const arrivalDate = toIsoDate(
    raw.arrival_date ?? raw["Arrival Date"] ?? raw.arrivalDate
  );
  const district = String(raw.district ?? raw["District"] ?? "").trim();
  const market = String(raw.market ?? raw["Market"] ?? "").trim();
  const commodity = String(raw.commodity ?? raw["Commodity"] ?? "").trim();
  const variety = String(raw.variety ?? raw["Variety"] ?? "").trim();

  const modalPrice = Number.parseFloat(
    String(raw.modal_price ?? raw["Modal Price"] ?? raw.modalPrice ?? "")
  );
  const minPriceRaw = Number.parseFloat(
    String(raw.min_price ?? raw["Min Price"] ?? raw.minPrice ?? "")
  );
  const maxPriceRaw = Number.parseFloat(
    String(raw.max_price ?? raw["Max Price"] ?? raw.maxPrice ?? "")
  );

  if (!arrivalDate || !market || !commodity || Number.isNaN(modalPrice)) {
    return null;
  }

  return {
    arrivalDate,
    district: district || "Karnataka",
    market,
    commodity,
    variety: variety || "Standard",
    minPrice: Number.isNaN(minPriceRaw) ? modalPrice : minPriceRaw,
    maxPrice: Number.isNaN(maxPriceRaw) ? modalPrice : maxPriceRaw,
    modalPrice,
  };
}

/**
 * Parses clean_data.csv text into MandiPriceRow records for all commodities.
 */
export function parseMandiCsv(csvText: string): MandiPriceRow[] {
  const lines = csvText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  if (lines.length <= 1) return [];

  const rows: MandiPriceRow[] = [];

  for (let i = 1; i < lines.length; i += 1) {
    const parts = parseCsvLine(lines[i]);
    if (parts.length < 8) continue;

    const [
      arrivalDate,
      district,
      market,
      commodity,
      variety,
      minStr,
      maxStr,
      modalStr,
    ] = parts;

    const modalPrice = Number.parseFloat(modalStr);
    if (!arrivalDate || !market || !commodity || Number.isNaN(modalPrice)) {
      continue;
    }

    const minPrice = Number.parseFloat(minStr);
    const maxPrice = Number.parseFloat(maxStr);

    rows.push({
      arrivalDate: toIsoDate(arrivalDate),
      district: district || "Karnataka",
      market,
      commodity,
      variety: variety || "Standard",
      minPrice: Number.isNaN(minPrice) ? modalPrice : minPrice,
      maxPrice: Number.isNaN(maxPrice) ? modalPrice : maxPrice,
      modalPrice,
    });
  }

  return rows;
}

/**
 * Returns sorted distinct commodity names from a row list.
 */
export function getDistinctCommodities(rows: MandiPriceRow[]): string[] {
  const set = new Set<string>();
  for (const row of rows) {
    if (row.commodity) set.add(row.commodity);
  }
  return Array.from(set).sort((a, b) => a.localeCompare(b));
}

/**
 * Returns sorted distinct varieties available for a given commodity.
 */
export function getVarietiesForCrop(
  rows: MandiPriceRow[],
  commodity: string
): string[] {
  const set = new Set<string>();
  for (const row of rows) {
    if (row.commodity === commodity && row.variety) {
      set.add(row.variety);
    }
  }
  return Array.from(set).sort((a, b) => a.localeCompare(b));
}

/**
 * Returns the latest arrival date across the provided rows (YYYY-MM-DD).
 */
export function getMaxArrivalDate(rows: MandiPriceRow[]): string | null {
  let maxDate = "";
  for (const row of rows) {
    if (row.arrivalDate > maxDate) {
      maxDate = row.arrivalDate;
    }
  }
  return maxDate || null;
}

/**
 * Returns today's date in IST (YYYY-MM-DD) for daily freshness comparisons.
 */
export function getTodayIsoIST(): string {
  try {
    return new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Kolkata",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(new Date());
  } catch {
    return new Date().toISOString().slice(0, 10);
  }
}

/**
 * Counts distinct Karnataka districts and APMC markets across rows.
 */
export function getDatasetCoverageCounts(rows: MandiPriceRow[]): {
  districtCount: number;
  marketCount: number;
} {
  const districts = new Set<string>();
  const markets = new Set<string>();
  for (const r of rows) {
    if (r.district) districts.add(r.district);
    if (r.market) markets.add(r.market);
  }
  return {
    districtCount: districts.size,
    marketCount: markets.size,
  };
}

/**
 * Queries Supabase `mandi_prices` across paginated 1,000-row chunks (bypassing
 * PostgREST's default 1,000-row limit) to return ALL distinct commodity names,
 * global latest arrival date, total district/APMC counts, and optional `mandi_distances`.
 */
export async function fetchDistinctCommoditiesFromSupabase(): Promise<{
  commodities: string[];
  districts: string[];
  maxArrivalDate: string | null;
  districtCount: number;
  marketCount: number;
  distances: Record<string, number>;
  marketDistricts: Record<string, string>;
  marketCoords: Record<string, { lat: number; lon: number }>;
} | null> {
  const supabase = getSupabaseClient();
  if (!supabase) return null;

  try {
    const commoditySet = new Set<string>();
    const districtSet = new Set<string>();
    const marketSet = new Set<string>();
    const marketDistricts: Record<string, string> = {};
    let maxDate = "";
    let offset = 0;

    while (true) {
      const { data, error } = await supabase
        .from("mandi_prices")
        .select("commodity, arrival_date, district, market")
        .order("id", { ascending: true })
        .range(offset, offset + SUPABASE_PAGE_SIZE - 1);

      if (error || !data) {
        if (offset === 0) return null;
        break;
      }

      for (const item of data as Record<string, unknown>[]) {
        const commodity = String(
          item.commodity ?? item["Commodity"] ?? ""
        ).trim();
        const arrivalDate = toIsoDate(
          item.arrival_date ?? item["Arrival Date"]
        );
        const district = String(
          item.district ?? item["District"] ?? ""
        ).trim();
        const market = String(item.market ?? item["Market"] ?? "").trim();

        if (commodity) commoditySet.add(commodity);
        if (district) districtSet.add(district);
        if (market) {
          marketSet.add(market);
          if (district && !marketDistricts[market]) {
            marketDistricts[market] = district;
          }
        }
        if (arrivalDate > maxDate) maxDate = arrivalDate;
      }

      if (data.length < SUPABASE_PAGE_SIZE) {
        break;
      }
      offset += SUPABASE_PAGE_SIZE;
    }

    const commodities = Array.from(commoditySet).sort((a, b) =>
      a.localeCompare(b)
    );
    const districts = Array.from(districtSet).sort((a, b) =>
      a.localeCompare(b)
    );
    if (commodities.length === 0) return null;

    // Fetch dynamic market coordinates & exact (origin_district, market) distances from `mandi_distances`.
    // Legacy rows without `origin_district` are NOT assumed to match arbitrary user origins.
    const distances: Record<string, number> = {};
    const marketCoords: Record<string, { lat: number; lon: number }> = {};
    const { data: distData } = await supabase
      .from("mandi_distances")
      .select("*");

    if (distData) {
      for (const item of distData as Record<string, unknown>[]) {
        const mkt = String(item.market ?? item.market_name ?? "").trim();
        const dist = String(item.district ?? "").trim();
        const originDist = String(item.origin_district ?? "").trim();
        const km = Number.parseFloat(String(item.distance_km ?? ""));
        const lat = Number.parseFloat(String(item.latitude ?? ""));
        const lon = Number.parseFloat(String(item.longitude ?? ""));
        if (mkt && originDist && !Number.isNaN(km) && km >= 0) {
          const exactKey = buildOriginMarketDistanceKey(originDist, mkt);
          if (exactKey) distances[exactKey] = km;
        }
        if (mkt && dist && !marketDistricts[mkt]) {
          marketDistricts[mkt] = dist;
        }
        if (mkt && Number.isFinite(lat) && Number.isFinite(lon)) {
          marketCoords[mkt] = { lat, lon };
        }
      }
    }

    return {
      commodities,
      districts,
      maxArrivalDate: maxDate || null,
      districtCount: districtSet.size,
      marketCount: marketSet.size,
      distances,
      marketDistricts,
      marketCoords,
    };
  } catch {
    return null;
  }
}

/**
 * Dynamically queries Supabase `mandi_prices` for all rows of a selected commodity,
 * paginating beyond the 1,000-row cap if needed.
 */
export async function fetchCropRowsFromSupabase(
  commodity: string
): Promise<MandiPriceRow[] | null> {
  const supabase = getSupabaseClient();
  if (!supabase || !commodity) return null;

  try {
    const normalized: MandiPriceRow[] = [];
    let offset = 0;

    while (true) {
      const { data, error } = await supabase
        .from("mandi_prices")
        .select("*")
        .eq("commodity", commodity)
        .order("arrival_date", { ascending: false })
        .order("id", { ascending: true })
        .range(offset, offset + SUPABASE_PAGE_SIZE - 1);

      if (error || !data) {
        if (offset === 0) return null;
        break;
      }

      for (const raw of data as Record<string, unknown>[]) {
        const row = normalizeMandiRow(raw);
        if (row) normalized.push(row);
      }

      if (data.length < SUPABASE_PAGE_SIZE) {
        break;
      }
      offset += SUPABASE_PAGE_SIZE;
    }

    return normalized;
  } catch {
    return null;
  }
}

/**
 * Applies the 10-day freshness filter (cutoff = maxArrivalDate - 10 days),
 * maps each APMC market to its distance from Mandya (defaulting gracefully
 * if unlisted so zero crops fail to render), deducts transport + hamali,
 * and returns markets sorted descending by net profit per quintal.
 */
export function rankMandisByNetProfit(params: {
  rows: MandiPriceRow[];
  crop: string;
  variety: string;
  quantityQtl: number;
  ratePerKm: number;
  hamaliPerQtl: number;
  globalMaxDate?: string | null;
  marketDistances?: Record<string, number>;
  customDistances?: Record<string, number>;
}): RankedMandiResult[] {
  const {
    rows,
    crop,
    variety,
    quantityQtl,
    ratePerKm,
    hamaliPerQtl,
    globalMaxDate,
    marketDistances = MARKET_DISTANCES_KM,
    customDistances = {},
  } = params;

  const cropRows = rows.filter((r) => r.commodity === crop);
  if (cropRows.length === 0) return [];

  const maxDate =
    globalMaxDate || getMaxArrivalDate(rows) || getMaxArrivalDate(cropRows);
  const cutoffDate = maxDate
    ? subtractDaysIso(maxDate, FRESHNESS_WINDOW_DAYS)
    : "";

  const freshRows = cropRows.filter(
    (r) =>
      (!cutoffDate || r.arrivalDate >= cutoffDate) &&
      (variety === "ALL" || r.variety === variety)
  );

  // If a crop's latest entries are older than the global 10-day cutoff, fall back to its latest entries
  const sourceRows =
    freshRows.length > 0
      ? freshRows
      : cropRows.filter((r) => variety === "ALL" || r.variety === variety);

  const latestByMarket = new Map<string, MandiPriceRow>();
  for (const row of sourceRows) {
    const existing = latestByMarket.get(row.market);
    if (
      !existing ||
      row.arrivalDate > existing.arrivalDate ||
      (row.arrivalDate === existing.arrivalDate &&
        row.modalPrice > existing.modalPrice)
    ) {
      latestByMarket.set(row.market, row);
    }
  }

  const safeQty = Math.max(1, quantityQtl);
  const safeRate = Math.max(0, ratePerKm);
  const safeHamali = Math.max(0, hamaliPerQtl);

  const computed = Array.from(latestByMarket.values()).map((row) => {
    const customKm = customDistances[row.market];
    const hasCustom =
      typeof customKm === "number" && Number.isFinite(customKm) && customKm >= 0;
    const distanceKm = hasCustom
      ? customKm
      : (marketDistances[row.market] ?? DEFAULT_FALLBACK_DISTANCE_KM);

    const grossRevenue = Math.round(row.modalPrice * safeQty);
    const transportTotal = Math.round(distanceKm * safeRate);
    const hamaliTotal = Math.round(safeQty * safeHamali);
    const totalDeductions = transportTotal + hamaliTotal;
    const totalNet = grossRevenue - totalDeductions;
    const netPerQtl = Math.round(totalNet / safeQty);
    const deductionPerQtl = Math.round(totalDeductions / safeQty);
    const transportPerQtl = transportTotal / safeQty;

    return {
      rank: 0,
      market: row.market,
      district: row.district,
      commodity: row.commodity,
      variety: row.variety,
      arrivalDate: row.arrivalDate,
      minPrice: row.minPrice,
      maxPrice: row.maxPrice,
      modalPrice: row.modalPrice,
      distanceKm,
      isCustomDistance: hasCustom,
      grossRevenue,
      transportTotal,
      hamaliTotal,
      totalDeductions,
      transportPerQtl,
      hamaliPerQtl: safeHamali,
      deductionPerQtl,
      netPerQtl,
      totalNet,
    };
  });

  computed.sort(
    (a, b) => b.totalNet - a.totalNet || a.distanceKm - b.distanceKm
  );

  return computed.map((item, idx) => ({
    ...item,
    rank: idx + 1,
  }));
}
