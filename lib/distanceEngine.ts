import { APMC_COORDINATES, APMC_COORDINATES_MAP } from "@/data/apmcCoordinates";
import {
  KARNATAKA_DISTRICTS,
  type KarnatakaDistrict,
  type KarnatakaTaluk,
} from "@/data/karnatakaLocations";

export const HAVERSINE_ROAD_FACTOR = 1.25;
export const UNMAPPED_APMC_FALLBACK_KM = 95;
const INTRA_DISTRICT_FALLBACK_KM = 14;

export interface OriginLocation {
  labelEn: string;
  labelKn: string;
  districtEn?: string;
  districtKn?: string;
  lat: number;
  lon: number;
  source: "gps" | "manual";
}

export interface DistanceEngineResult {
  distancesByMarket: Record<string, number>;
  engine: "osrm" | "haversine-fallback";
}

function toRadians(deg: number): number {
  return (deg * Math.PI) / 180;
}

/**
 * Great-circle Haversine distance in kilometers between two coordinates.
 */
export function haversineKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const earthRadiusKm = 6371;
  const dLat = toRadians(lat2 - lat1);
  const dLon = toRadians(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRadians(lat1)) *
      Math.cos(toRadians(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return earthRadiusKm * c;
}

/**
 * Finds the closest Karnataka district and taluk for given GPS coordinates.
 */
export function findNearestKarnatakaDistrict(
  lat: number,
  lon: number
): { district: KarnatakaDistrict; taluk: KarnatakaTaluk } {
  let bestDistrict = KARNATAKA_DISTRICTS[0];
  let bestTaluk = bestDistrict.taluks[0];
  let minDistance = Number.POSITIVE_INFINITY;

  for (const district of KARNATAKA_DISTRICTS) {
    for (const taluk of district.taluks) {
      const dist = haversineKm(lat, lon, taluk.lat, taluk.lon);
      if (dist < minDistance) {
        minDistance = dist;
        bestDistrict = district;
        bestTaluk = taluk;
      }
    }
  }

  return { district: bestDistrict, taluk: bestTaluk };
}

/**
 * Synchronously resolves raw GPS coordinates to the nearest Karnataka district
 * and specific taluk/area with bilingual English & Kannada labels (zero API wait).
 */
export function resolveOriginFromCoordinates(
  lat: number,
  lon: number
): OriginLocation {
  const { district, taluk } = findNearestKarnatakaDistrict(lat, lon);

  const labelEn =
    taluk.nameEn.toLowerCase() === district.nameEn.toLowerCase()
      ? district.nameEn
      : `${taluk.nameEn}, ${district.nameEn}`;
  const labelKn =
    taluk.nameKn === district.nameKn
      ? district.nameKn
      : `${taluk.nameKn}, ${district.nameKn}`;

  return {
    labelEn,
    labelKn,
    districtEn: district.nameEn,
    districtKn: district.nameKn,
    lat,
    lon,
    source: "gps",
  };
}

/**
 * Finds the closest Karnataka APMC yard to given coordinates.
 */
export function findNearestApmcMarket(lat: number, lon: number) {
  let nearest = APMC_COORDINATES[0];
  let minDistance = Number.POSITIVE_INFINITY;

  for (const apmc of APMC_COORDINATES) {
    const dist = haversineKm(lat, lon, apmc.lat, apmc.lon);
    if (dist < minDistance) {
      minDistance = dist;
      nearest = apmc;
    }
  }

  return nearest;
}

/**
 * Estimates road distance using Haversine * 1.25 winding factor.
 */
export function estimateRoadKmHaversine(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const straightKm = haversineKm(lat1, lon1, lat2, lon2);
  if (straightKm < 0.4) return 0;
  return Math.max(1, Math.round(straightKm * HAVERSINE_ROAD_FACTOR));
}

const KARNATAKA_PLACE_ALIAS_MAP: Record<string, string> = {
  bangalore: "bengaluru urban",
  bengaluru: "bengaluru urban",
  "bangalore urban": "bengaluru urban",
  "bengaluru urban": "bengaluru urban",
  "bangalore rural": "bengaluru rural",
  "bengaluru rural": "bengaluru rural",
  "bengaluru south": "ramanagara",
  "bangalore south": "ramanagara",
  hoskote: "hosakote",
  doddaballapur: "doddaballapura",
  bangarpet: "bangarapet",
  mysore: "mysuru",
  belgaum: "belagavi",
  hubli: "hubballi",
  shimoga: "shivamogga",
  tumkur: "tumakuru",
  bellary: "ballari",
  gulbarga: "kalaburagi",
  bijapur: "vijayapura",
  chikmagalur: "chikkamagaluru",
  davangere: "davanagere",
  mangalore: "mangaluru",
  hospet: "hosapete",
  bagalkot: "bagalkote",
  yadgiri: "yadgir",
  chamarajnagar: "chamarajanagara",
  chamrajnagar: "chamarajanagara",
  chikkaballapur: "chikkaballapura",
  ramanagar: "ramanagara",
  arasikere: "arasikere",
  arsikere: "arasikere",
  krishnarajapet: "k.r. pet",
  "kr pet": "k.r. pet",
  "kr nagar": "k.r. nagar",
  sagar: "sagara",
  gangavati: "gangavathi",
  shorapur: "surpur",
};

const KNOWN_APMC_SUBSTRING_COORDS: Array<{
  match: string;
  lat: number;
  lon: number;
}> = [
  { match: "binny mill", lat: 12.971, lon: 77.5618 },
  { match: "andrahalli", lat: 13.0054, lon: 77.4933 },
  { match: "peenya", lat: 13.0285, lon: 77.5197 },
  { match: "yeshwanthpur", lat: 13.0258, lon: 77.5489 },
  { match: "yeshwantpur", lat: 13.0258, lon: 77.5489 },
  { match: "dasarahalli", lat: 13.0439, lon: 77.5125 },
  { match: "kengeri", lat: 12.9073, lon: 77.482 },
  { match: "nagarbhavi", lat: 12.9612, lon: 77.5112 },
  { match: "vijayanagar", lat: 12.9719, lon: 77.53 },
  { match: "yelahanka", lat: 13.1007, lon: 77.5963 },
];

function normalizePlaceKey(raw: string | undefined): string {
  if (!raw) return "";
  const cleaned = raw
    .replace(/\s*\(.*?\)\s*/g, " ")
    .replace(/\b(FF&V|F&V)\b/gi, " ")
    .replace(/\s+APMC$/i, "")
    .replace(/\s+district$/i, "")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
  return KARNATAKA_PLACE_ALIAS_MAP[cleaned] ?? cleaned;
}

function findCoordinatesInDistrictDirectory(
  placeName: string
): { lat: number; lon: number } | null {
  const key = normalizePlaceKey(placeName);
  if (!key) return null;

  const firstSegment = normalizePlaceKey(key.split(/[-,/]/)[0]);

  for (const district of KARNATAKA_DISTRICTS) {
    if (
      district.nameEn.toLowerCase() === key ||
      district.nameEn.toLowerCase() === firstSegment
    ) {
      const primaryTaluk = district.taluks[0];
      if (primaryTaluk) {
        return { lat: primaryTaluk.lat, lon: primaryTaluk.lon };
      }
    }

    for (const taluk of district.taluks) {
      const talukKey = taluk.nameEn.toLowerCase();
      if (talukKey === key || talukKey === firstSegment) {
        return { lat: taluk.lat, lon: taluk.lon };
      }
    }
  }

  return null;
}

export interface DistanceLookupOptions {
  marketDistricts?: Record<string, string>;
  dynamicCoords?: Record<string, { lat: number; lon: number }>;
  /** Keyed by buildOriginMarketDistanceKey(originDistrict, marketName). */
  exactOriginMarketDistances?: Record<string, number>;
  originDistrict?: string;
}

/**
 * Normalizes an (origin_district, market_name) pair into a canonical lookup key
 * so exact rows in `public.mandi_distances` match regardless of casing or aliases.
 */
export function buildOriginMarketDistanceKey(
  originDistrict: string | undefined,
  marketName: string | undefined
): string {
  const distKey = normalizePlaceKey(originDistrict);
  const marketKey = (marketName ?? "").trim().toLowerCase().replace(/\s+/g, " ");
  if (!distKey || !marketKey) return "";
  return `${distKey}::${marketKey}`;
}

/**
 * Resolves coordinates for ANY Karnataka APMC using:
 * 1) Supabase cached coordinates from `mandi_distances`
 * 2) Static `APMC_COORDINATES_MAP`
 * 3) Known APMC/locality keyword coordinates (e.g. Binny Mill, Yeshwanthpur, Andrahalli)
 * 4) All-Karnataka 31-district & taluk directory match on market name
 * 5) Fallback match on the row's district name
 */
export function resolveApmcCoordinates(
  market: string,
  district?: string,
  dynamicCoords?: Record<string, { lat: number; lon: number }>
): { lat: number; lon: number } | null {
  const cached = dynamicCoords?.[market];
  if (
    cached &&
    typeof cached.lat === "number" &&
    typeof cached.lon === "number"
  ) {
    return cached;
  }

  const staticEntry = APMC_COORDINATES_MAP[market];
  if (staticEntry) {
    return { lat: staticEntry.lat, lon: staticEntry.lon };
  }

  const lowerMarket = market.trim().toLowerCase();
  for (const known of KNOWN_APMC_SUBSTRING_COORDS) {
    if (lowerMarket.includes(known.match)) {
      return { lat: known.lat, lon: known.lon };
    }
  }

  const marketMatch = findCoordinatesInDistrictDirectory(market);
  if (marketMatch) {
    return marketMatch;
  }

  if (district) {
    const districtMatch = findCoordinatesInDistrictDirectory(district);
    if (districtMatch) {
      return districtMatch;
    }
  }

  return null;
}

/**
 * Generalized distance resolver for ALL origins and ALL Karnataka APMC markets:
 * 1) Exact (origin_district, market_name) match from `public.mandi_distances`
 * 2) Coordinate-based Haversine × 1.25 road estimate (from Supabase lat/lon,
 *    static APMC coords, locality/APMC keywords, taluk/district directory)
 * 3) Same normalized district match (intra-district fallback: 14 km)
 * 4) Neutral unmapped fallback (95 km) — never falls back to Mandya.
 */
export function computeFallbackDistances(
  originLat: number,
  originLon: number,
  marketNames: string[],
  options: DistanceLookupOptions = {}
): Record<string, number> {
  const result: Record<string, number> = {};
  const originDistrictKey = normalizePlaceKey(options.originDistrict);

  for (const market of marketNames) {
    // 1) Exact (origin_district, market_name) lookup first
    const exactKey = buildOriginMarketDistanceKey(options.originDistrict, market);
    const exactKm = exactKey
      ? options.exactOriginMarketDistances?.[exactKey]
      : undefined;
    if (typeof exactKm === "number" && Number.isFinite(exactKm) && exactKm >= 0) {
      result[market] = Math.round(exactKm);
      continue;
    }

    // 2) Coordinate-based Haversine × 1.25 road distance
    const marketDistrict = options.marketDistricts?.[market];
    const coords = resolveApmcCoordinates(
      market,
      marketDistrict,
      options.dynamicCoords
    );
    if (coords) {
      result[market] = estimateRoadKmHaversine(
        originLat,
        originLon,
        coords.lat,
        coords.lon
      );
      continue;
    }

    // 3) Same normalized district as the user's origin
    const marketDistrictKey = normalizePlaceKey(marketDistrict);
    if (
      originDistrictKey &&
      marketDistrictKey &&
      originDistrictKey === marketDistrictKey
    ) {
      result[market] = INTRA_DISTRICT_FALLBACK_KM;
      continue;
    }

    // 4) Neutral unmapped fallback (never tied to any single reference city)
    result[market] = UNMAPPED_APMC_FALLBACK_KM;
  }
  return result;
}

/**
 * Queries the keyless OSRM Driving Table API in chunks of 50 markets to retrieve
 * real road distances (km) from the farmer's origin to ANY Karnataka APMC.
 * Honors exact (origin_district, market_name) matches first, and automatically
 * falls back to coordinate Haversine * 1.25 (or same-district match) if offline.
 */
export async function fetchRoadDistancesFromOrigin(
  originLat: number,
  originLon: number,
  marketNames: string[],
  callerSignal?: AbortSignal,
  options: DistanceLookupOptions = {}
): Promise<DistanceEngineResult> {
  const uniqueMarkets = Array.from(new Set(marketNames)).filter(Boolean);
  const fallback = computeFallbackDistances(
    originLat,
    originLon,
    uniqueMarkets,
    options
  );

  // Skip OSRM only for markets that already have an exact (origin_district, market_name) row
  const exactHitSet = new Set<string>();
  for (const market of uniqueMarkets) {
    const exactKey = buildOriginMarketDistanceKey(options.originDistrict, market);
    const exactKm = exactKey
      ? options.exactOriginMarketDistances?.[exactKey]
      : undefined;
    if (typeof exactKm === "number" && Number.isFinite(exactKm) && exactKm >= 0) {
      exactHitSet.add(market);
    }
  }

  const mappedEntries = uniqueMarkets
    .filter((market) => !exactHitSet.has(market))
    .map((market) => ({
      market,
      coords: resolveApmcCoordinates(
        market,
        options.marketDistricts?.[market],
        options.dynamicCoords
      ),
    }))
    .filter(
      (entry): entry is { market: string; coords: { lat: number; lon: number } } =>
        Boolean(entry.coords)
    );

  if (mappedEntries.length === 0) {
    return { distancesByMarket: fallback, engine: "haversine-fallback" };
  }

  if (typeof navigator !== "undefined" && navigator.onLine === false) {
    return { distancesByMarket: fallback, engine: "haversine-fallback" };
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 6500);
  const onCallerAbort = () => controller.abort();
  callerSignal?.addEventListener("abort", onCallerAbort);

  const distancesByMarket: Record<string, number> = { ...fallback };
  let osrmSucceeded = false;
  const CHUNK_SIZE = 50;

  try {
    for (let i = 0; i < mappedEntries.length; i += CHUNK_SIZE) {
      if (controller.signal.aborted) break;
      const chunk = mappedEntries.slice(i, i + CHUNK_SIZE);
      const apmcCoordsParam = chunk
        .map(
          ({ coords }) =>
            `${coords.lon.toFixed(5)},${coords.lat.toFixed(5)}`
        )
        .join(";");

      const url = `https://router.project-osrm.org/table/v1/driving/${originLon.toFixed(
        5
      )},${originLat.toFixed(5)};${apmcCoordsParam}?sources=0&annotations=distance`;

      const response = await fetch(url, { signal: controller.signal });
      if (!response.ok) continue;

      const data = (await response.json()) as {
        code?: string;
        distances?: Array<Array<number | null>>;
      };

      const row = data.distances?.[0];
      if (
        data.code !== "Ok" ||
        !Array.isArray(row) ||
        row.length < chunk.length + 1
      ) {
        continue;
      }

      osrmSucceeded = true;
      chunk.forEach(({ market }, index) => {
        const meters = row[index + 1];
        if (typeof meters === "number" && Number.isFinite(meters) && meters >= 0) {
          const km = meters / 1000;
          distancesByMarket[market] =
            km < 0.4 ? 0 : Math.max(1, Math.round(km));
        }
      });
    }

    return {
      distancesByMarket,
      engine: osrmSucceeded ? "osrm" : "haversine-fallback",
    };
  } catch {
    return {
      distancesByMarket,
      engine: osrmSucceeded ? "osrm" : "haversine-fallback",
    };
  } finally {
    clearTimeout(timeoutId);
    callerSignal?.removeEventListener("abort", onCallerAbort);
  }
}

export interface ReverseGeocodeResult {
  labelEn: string;
  labelKn: string;
  placeName: string;
  districtName?: string;
}

const ENGLISH_TO_KANNADA_ALIASES: Record<string, string> = {
  bangalore: "ಬೆಂಗಳೂರು",
  bengaluru: "ಬೆಂಗಳೂರು",
  "bangalore urban": "ಬೆಂಗಳೂರು ನಗರ",
  "bengaluru urban": "ಬೆಂಗಳೂರು ನಗರ",
  "bangalore rural": "ಬೆಂಗಳೂರು ಗ್ರಾಮಾಂತರ",
  "bengaluru rural": "ಬೆಂಗಳೂರು ಗ್ರಾಮಾಂತರ",
  andrahalli: "ಅಂದ್ರಹಳ್ಳಿ",
  peenya: "ಪೀಣ್ಯ",
  yeshwanthpur: "ಯಶವಂತಪುರ",
  vijayanagar: "ವಿಜಯನಗರ",
  nagarbhavi: "ನಾಗರಭಾವಿ",
  kengeri: "ಕೆಂಗೇರಿ",
  "binny mill": "ಬಿನ್ನಿ ಮಿಲ್",
  rajajinagar: "ರಾಜಾಜಿನಗರ",
  malleswaram: "ಮಲ್ಲೇಶ್ವರಂ",
  jayanagar: "ಜಯನಗರ",
  banashankari: "ಬನಶಂಕರಿ",
  hebbal: "ಹೆಬ್ಬಾಳ",
  whitefield: "ವೈಟ್‌ಫೀಲ್ಡ್",
  "electronic city": "ಎಲೆಕ್ಟ್ರಾನಿಕ್ ಸಿಟಿ",
  mysore: "ಮೈಸೂರು",
  mysuru: "ಮೈಸೂರು",
  belgaum: "ಬೆಳಗಾವಿ",
  belagavi: "ಬೆಳಗಾವಿ",
  bellary: "ಬಳ್ಳಾರಿ",
  ballari: "ಬಳ್ಳಾರಿ",
  gulbarga: "ಕಲಬುರಗಿ",
  kalaburagi: "ಕಲಬುರಗಿ",
  bijapur: "ವಿಜಯಪುರ",
  vijayapura: "ವಿಜಯಪುರ",
  shimoga: "ಶಿವಮೊಗ್ಗ",
  shivamogga: "ಶಿವಮೊಗ್ಗ",
  tumkur: "ತುಮಕೂರು",
  tumakuru: "ತುಮಕೂರು",
  chikmagalur: "ಚಿಕ್ಕಮಗಳೂರು",
  chikkamagaluru: "ಚಿಕ್ಕಮಗಳೂರು",
  mangalore: "ಮಂಗಳೂರು",
  mangaluru: "ಮಂಗಳೂರು",
  hubli: "ಹುಬ್ಬಳ್ಳಿ",
  hubballi: "ಹುಬ್ಬಳ್ಳಿ",
  dharwad: "ಧಾರವಾಡ",
  mandya: "ಮಂಡ್ಯ",
  hassan: "ಹಾಸನ",
};

function cleanRegionName(raw: string | undefined): string {
  if (!raw) return "";
  return raw
    .replace(/\s+district$/i, "")
    .replace(/\s+taluk$/i, "")
    .replace(/^bangalore$/i, "Bengaluru")
    .replace(/^bangalore\s+(urban|rural)$/i, "Bengaluru $1")
    .trim();
}

function toKannadaPlaceToken(
  token: string,
  fallbackDistrict: KarnatakaDistrict
): string {
  const cleaned = cleanRegionName(token);
  if (!cleaned) return "";
  const lower = cleaned.toLowerCase();

  if (ENGLISH_TO_KANNADA_ALIASES[lower]) {
    return ENGLISH_TO_KANNADA_ALIASES[lower];
  }

  for (const district of KARNATAKA_DISTRICTS) {
    if (district.nameEn.toLowerCase() === lower) {
      return district.nameKn;
    }
    for (const taluk of district.taluks) {
      if (taluk.nameEn.toLowerCase() === lower) {
        return taluk.nameKn;
      }
    }
  }

  if (fallbackDistrict.nameEn.toLowerCase() === lower) {
    return fallbackDistrict.nameKn;
  }

  return cleaned;
}

/**
 * Formats an English locality string (e.g., "Magadi Road, Bengaluru Urban") into
 * a bilingual Kannada label using known Karnataka districts/taluks.
 */
export function formatLocalityToKannada(
  localityEn: string,
  lat: number,
  lon: number
): string {
  const trimmed = localityEn.trim();
  if (!trimmed) return "";
  const { district: fallbackDistrict } = findNearestKarnatakaDistrict(lat, lon);
  const parts = trimmed
    .split(",")
    .map((p) => p.trim())
    .filter(Boolean);
  if (parts.length === 0) return trimmed;
  return parts
    .map((part) => toKannadaPlaceToken(part, fallbackDistrict))
    .join(", ");
}

/**
 * Reverse-geocodes GPS coordinates via OpenStreetMap Nominatim for any location
 * across Karnataka (zero API keys required, 2500ms timeout).
 */
export async function reverseGeocodeNominatim(
  lat: number,
  lon: number,
  _locale: "kn" | "en" = "en"
): Promise<ReverseGeocodeResult | null> {
  void _locale;
  if (typeof navigator !== "undefined" && navigator.onLine === false) {
    return null;
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 2500);

  try {
    const url = `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}&zoom=16&addressdetails=1&namedetails=1&accept-language=en`;
    const response = await fetch(url, {
      signal: controller.signal,
      headers: {
        Accept: "application/json",
      },
    });
    if (!response.ok) return null;

    const data = (await response.json()) as {
      display_name?: string;
      address?: Record<string, string | undefined>;
      namedetails?: Record<string, string | undefined>;
    };

    const addr = data.address ?? {};
    const primaryRaw =
      addr.village ||
      addr.town ||
      addr.suburb ||
      addr.neighbourhood ||
      addr.road ||
      addr.hamlet ||
      addr.city_district ||
      (data.display_name ? data.display_name.split(",")[0]?.trim() : undefined);

    const primary = cleanRegionName(primaryRaw);

    const rawRegions = [addr.county, addr.state_district, addr.city]
      .map(cleanRegionName)
      .filter(Boolean);

    const secondary =
      rawRegions.find(
        (candidate) =>
          candidate.toLowerCase() !== primary.toLowerCase()
      ) ?? rawRegions[0] ?? "";

    const placeName = primary || secondary;
    if (!placeName) return null;

    const labelEn =
      primary && secondary && primary.toLowerCase() !== secondary.toLowerCase()
        ? `${primary}, ${secondary}`
        : placeName;

    const { district: nearestDistrict } = findNearestKarnatakaDistrict(lat, lon);

    const knPrimaryFromOsm = data.namedetails?.["name:kn"]?.trim();
    const hasKannadaScript = Boolean(
      knPrimaryFromOsm && /[\u0C80-\u0CFF]/.test(knPrimaryFromOsm)
    );
    const knPrimary = hasKannadaScript
      ? knPrimaryFromOsm!
      : toKannadaPlaceToken(primary, nearestDistrict);
    const knSecondary = secondary
      ? toKannadaPlaceToken(secondary, nearestDistrict)
      : "";

    const labelKn =
      knPrimary &&
      knSecondary &&
      knPrimary.toLowerCase() !== knSecondary.toLowerCase()
        ? `${knPrimary}, ${knSecondary}`
        : knPrimary || knSecondary || labelEn;

    const districtName =
      cleanRegionName(addr.state_district || addr.county || addr.city) ||
      undefined;

    return {
      labelEn,
      labelKn,
      placeName,
      districtName,
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timeoutId);
  }
}
