import { APMC_COORDINATES, APMC_COORDINATES_MAP } from "@/data/apmcCoordinates";
import {
  KARNATAKA_DISTRICTS,
  type KarnatakaDistrict,
  type KarnatakaTaluk,
} from "@/data/karnatakaLocations";

export const HAVERSINE_ROAD_FACTOR = 1.25;
export const UNMAPPED_APMC_FALLBACK_KM = 95;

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

/**
 * Computes offline/fallback Haversine * 1.25 road distances for all listed markets.
 */
export function computeFallbackDistances(
  originLat: number,
  originLon: number,
  marketNames: string[]
): Record<string, number> {
  const result: Record<string, number> = {};
  for (const market of marketNames) {
    const coords = APMC_COORDINATES_MAP[market];
    if (coords) {
      result[market] = estimateRoadKmHaversine(
        originLat,
        originLon,
        coords.lat,
        coords.lon
      );
    } else {
      result[market] = UNMAPPED_APMC_FALLBACK_KM;
    }
  }
  return result;
}

/**
 * Queries the keyless OSRM Driving Table API in a single batch call to retrieve
 * real road distances (km) from the farmer's origin to all Karnataka APMCs.
 * Automatically falls back to Haversine * 1.25 if offline or OSRM fails.
 */
export async function fetchRoadDistancesFromOrigin(
  originLat: number,
  originLon: number,
  marketNames: string[],
  callerSignal?: AbortSignal
): Promise<DistanceEngineResult> {
  const uniqueMarkets = Array.from(new Set(marketNames)).filter(Boolean);
  const fallback = computeFallbackDistances(originLat, originLon, uniqueMarkets);

  const mappedMarkets = uniqueMarkets.filter((m) => Boolean(APMC_COORDINATES_MAP[m]));
  if (mappedMarkets.length === 0) {
    return { distancesByMarket: fallback, engine: "haversine-fallback" };
  }

  if (typeof navigator !== "undefined" && navigator.onLine === false) {
    return { distancesByMarket: fallback, engine: "haversine-fallback" };
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 6500);
  const onCallerAbort = () => controller.abort();
  callerSignal?.addEventListener("abort", onCallerAbort);

  try {
    const apmcCoordsParam = mappedMarkets
      .map((market) => {
        const c = APMC_COORDINATES_MAP[market];
        return `${c.lon.toFixed(5)},${c.lat.toFixed(5)}`;
      })
      .join(";");

    const url = `https://router.project-osrm.org/table/v1/driving/${originLon.toFixed(5)},${originLat.toFixed(5)};${apmcCoordsParam}?sources=0&annotations=distance`;

    const response = await fetch(url, { signal: controller.signal });
    if (!response.ok) {
      return { distancesByMarket: fallback, engine: "haversine-fallback" };
    }

    const data = (await response.json()) as {
      code?: string;
      distances?: Array<Array<number | null>>;
    };

    const row = data.distances?.[0];
    if (data.code !== "Ok" || !Array.isArray(row) || row.length < mappedMarkets.length + 1) {
      return { distancesByMarket: fallback, engine: "haversine-fallback" };
    }

    const distancesByMarket: Record<string, number> = { ...fallback };
    mappedMarkets.forEach((market, index) => {
      const meters = row[index + 1];
      if (typeof meters === "number" && Number.isFinite(meters) && meters >= 0) {
        const km = meters / 1000;
        distancesByMarket[market] = km < 0.4 ? 0 : Math.max(1, Math.round(km));
      }
    });

    return { distancesByMarket, engine: "osrm" };
  } catch {
    return { distancesByMarket: fallback, engine: "haversine-fallback" };
  } finally {
    clearTimeout(timeoutId);
    callerSignal?.removeEventListener("abort", onCallerAbort);
  }
}

export interface ReverseGeocodeResult {
  placeName: string;
  districtName?: string;
}

/**
 * Reverse-geocodes GPS coordinates via OpenStreetMap Nominatim without API keys.
 */
export async function reverseGeocodeNominatim(
  lat: number,
  lon: number,
  locale: "kn" | "en"
): Promise<ReverseGeocodeResult | null> {
  if (typeof navigator !== "undefined" && navigator.onLine === false) {
    return null;
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 5500);

  try {
    const lang = locale === "kn" ? "kn,en" : "en";
    const url = `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat.toFixed(6)}&lon=${lon.toFixed(6)}&accept-language=${encodeURIComponent(lang)}`;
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
    };

    const addr = data.address ?? {};
    const placeName =
      addr.village ||
      addr.town ||
      addr.city ||
      addr.suburb ||
      addr.hamlet ||
      addr.county ||
      addr.state_district ||
      (data.display_name ? data.display_name.split(",")[0]?.trim() : undefined);

    const districtName = addr.state_district || addr.county || addr.state;

    if (!placeName) return null;
    return { placeName, districtName };
  } catch {
    return null;
  } finally {
    clearTimeout(timeoutId);
  }
}
