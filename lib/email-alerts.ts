import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { Resend } from "resend";
import { KARNATAKA_DISTRICTS } from "@/data/karnatakaLocations";
import {
  buildOriginMarketDistanceKey,
  computeFallbackDistances,
} from "@/lib/distanceEngine";
import {
  MAX_ALERT_CROPS_COUNT,
  sanitizeAlertCrops,
  sanitizeCropName,
} from "@/lib/farmer-profile";
import {
  classifyCropPerishability,
  sanitizeTargetAlerts,
  type TargetAlertItem,
} from "@/lib/price-intelligence";
import { formatArrivalDate, formatINR, getCropDisplay, getTranslations } from "@/lib/i18n";
import {
  DEFAULT_HAMALI_PER_QTL,
  DEFAULT_QUANTITY_QTL,
  DEFAULT_RATE_PER_KM,
  normalizeMandiRow,
  rankMandisByNetProfit,
  type MandiPriceRow,
  type RankedMandiResult,
} from "@/lib/mandi-data";

export type AlertDeliveryChannel = "email" | "sms" | "whatsapp";

export interface AlertRecipientProfile {
  id: string;
  email: string | null;
  full_name: string | null;
  preferred_district: string | null;
  preferred_crop?: string | null;
  preferred_commodities?: string[] | null;
  daily_email_alerts?: boolean | null;
  daily_alerts_enabled?: boolean | null;
  last_emailed_date?: string | null;
  last_searched_crop?: string | null;
  alert_crops?: string[] | null;
  target_alerts?: TargetAlertItem[] | null;
  preferred_language?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  district?: string | null;
  taluk?: string | null;
  locality?: string | null;
}

export interface DailyAlertErrorItem {
  farmerId: string;
  email?: string;
  reason: string;
}

export interface DailyAlertsRunSummary {
  sent: number;
  skipped: number;
  failed: number;
  latestDataDate: string | null;
  arrivalDate: string | null;
  errors: DailyAlertErrorItem[];
  targetTriggersSent?: number;
  reason?: string;
}

export interface TestAlertOverrides {
  crop?: string;
  variety?: string;
  quantityQtl?: number;
  ratePerKm?: number;
  hamaliPerQtl?: number;
  originDistrictEn?: string;
  originDistrictKn?: string;
  originLabel?: string;
  originLat?: number;
  originLon?: number;
}

const DEFAULT_APP_URL = "https://kishanbhav.vercel.app/";
const DEFAULT_FROM_EMAIL = "KisanBhav Alerts <alerts@kishanbhav.online>";
const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function normalizeIsoDate(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const candidate = value.trim().slice(0, 10);
  return ISO_DATE_RE.test(candidate) ? candidate : null;
}

function validateFromEmail(rawFrom: string): string {
  const cleaned = rawFrom.trim();
  if (!cleaned || /[\r\n]/.test(cleaned) || !cleaned.includes("@")) {
    throw new Error("EMAIL_FROM is invalid. Provide a valid sender address.");
  }
  return cleaned;
}

function getSupabaseServerConfig(): {
  url: string;
  serviceRoleKey: string;
  anonKey: string;
} {
  const url =
    process.env.SUPABASE_URL?.trim() ||
    process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() ||
    "https://dizvrwjwlvviuxuwbkyp.supabase.co";
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() || "";
  const anonKey =
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() ||
    "sb_publishable_w-m-9irllAzYvUukj6Pi-g_ONwDtfNe";
  return { url, serviceRoleKey, anonKey };
}

export function createSupabaseUserScopedClient(accessToken: string): SupabaseClient {
  const { url, anonKey } = getSupabaseServerConfig();
  return createClient(url, anonKey, {
    global: {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    },
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}

export function createSupabaseAdminClient(): SupabaseClient {
  const { url, serviceRoleKey } = getSupabaseServerConfig();
  if (!url || !serviceRoleKey) {
    throw new Error(
      "Missing SUPABASE_URL (or NEXT_PUBLIC_SUPABASE_URL) or SUPABASE_SERVICE_ROLE_KEY."
    );
  }
  return createClient(url, serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}

export function createSupabaseAuthVerifierClient(): SupabaseClient {
  const { url, serviceRoleKey, anonKey } = getSupabaseServerConfig();
  const key = serviceRoleKey || anonKey;
  if (!url || !key) {
    throw new Error("Missing Supabase URL or API key for auth verification.");
  }
  return createClient(url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}

function getResendConfig(): { apiKey: string; fromEmail: string; appUrl: string } {
  const apiKey = process.env.RESEND_API_KEY?.trim() || "";
  if (!apiKey || /[\r\n]/.test(apiKey)) {
    throw new Error("RESEND_API_KEY is not configured or invalid on the server.");
  }
  const fromEmail = validateFromEmail(
    process.env.EMAIL_FROM?.trim() ||
      process.env.RESEND_FROM_EMAIL?.trim() ||
      DEFAULT_FROM_EMAIL
  );
  const appUrl =
    process.env.NEXT_PUBLIC_APP_URL?.trim() || DEFAULT_APP_URL;
  return { apiKey, fromEmail, appUrl };
}

function subtractDaysIso(isoDate: string, days: number): string {
  const parsed = new Date(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  parsed.setUTCDate(parsed.getUTCDate() - days);
  return parsed.toISOString().slice(0, 10);
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

async function fetchLatestPublishedArrivalDate(
  admin: SupabaseClient
): Promise<string | null> {
  const { data, error } = await admin
    .from("mandi_prices")
    .select("arrival_date")
    .order("arrival_date", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error || !data?.arrival_date) return null;
  return normalizeIsoDate(String(data.arrival_date));
}

async function fetchRecentMandiRows(
  admin: SupabaseClient,
  latestArrivalDate: string
): Promise<MandiPriceRow[]> {
  const cutoffIso = subtractDaysIso(latestArrivalDate, 10);
  const pageSize = 1000;
  let offset = 0;
  const rows: MandiPriceRow[] = [];

  while (true) {
    const { data, error } = await admin
      .from("mandi_prices")
      .select(
        "arrival_date, district, market, commodity, variety, min_price, max_price, modal_price"
      )
      .gte("arrival_date", cutoffIso)
      .lte("arrival_date", latestArrivalDate)
      .order("arrival_date", { ascending: false })
      .range(offset, offset + pageSize - 1);

    if (error) {
      throw new Error(`Failed loading mandi_prices: ${error.message}`);
    }

    if (!data || data.length === 0) break;

    for (const raw of data as Record<string, unknown>[]) {
      const normalized = normalizeMandiRow(raw);
      if (normalized) rows.push(normalized);
    }

    if (data.length < pageSize) break;
    offset += pageSize;
  }

  return rows;
}

async function fetchMandiDistanceContext(admin: SupabaseClient): Promise<{
  exactOriginMarketDistances: Record<string, number>;
  marketDistricts: Record<string, string>;
  dynamicCoords: Record<string, { lat: number; lon: number }>;
}> {
  const { data } = await admin.from("mandi_distances").select("*");

  const exactOriginMarketDistances: Record<string, number> = {};
  const marketDistricts: Record<string, string> = {};
  const dynamicCoords: Record<string, { lat: number; lon: number }> = {};

  for (const raw of (data ?? []) as Record<string, unknown>[]) {
    const market = String(raw.market ?? raw.market_name ?? "").trim();
    if (!market) continue;

    if (typeof raw.district === "string" && raw.district.trim()) {
      marketDistricts[market] = raw.district.trim();
    }
    const originDistrict =
      typeof raw.origin_district === "string" ? raw.origin_district.trim() : "";
    const km = Number.parseFloat(String(raw.distance_km ?? ""));
    if (originDistrict && Number.isFinite(km) && km >= 0) {
      const exactKey = buildOriginMarketDistanceKey(originDistrict, market);
      if (exactKey) exactOriginMarketDistances[exactKey] = km;
    }
    if (
      typeof raw.latitude === "number" &&
      Number.isFinite(raw.latitude) &&
      typeof raw.longitude === "number" &&
      Number.isFinite(raw.longitude)
    ) {
      dynamicCoords[market] = { lat: raw.latitude, lon: raw.longitude };
    }
  }

  return { exactOriginMarketDistances, marketDistricts, dynamicCoords };
}

function resolveFarmerOrigin(
  profile: AlertRecipientProfile | null,
  overrides?: TestAlertOverrides
): {
  lat: number;
  lon: number;
  districtEn: string;
  districtKn: string;
  label: string;
} {
  if (
    typeof overrides?.originLat === "number" &&
    Number.isFinite(overrides.originLat) &&
    typeof overrides?.originLon === "number" &&
    Number.isFinite(overrides.originLon)
  ) {
    return {
      lat: overrides.originLat,
      lon: overrides.originLon,
      districtEn: overrides.originDistrictEn || "Karnataka",
      districtKn: overrides.originDistrictKn || "ಕರ್ನಾಟಕ",
      label:
        overrides.originLabel ||
        overrides.originDistrictEn ||
        "Karnataka",
    };
  }

  if (
    typeof profile?.latitude === "number" &&
    Number.isFinite(profile.latitude) &&
    typeof profile?.longitude === "number" &&
    Number.isFinite(profile.longitude)
  ) {
    const districtName =
      profile.preferred_district || profile.district || "Karnataka";
    const matchedDistrict = KARNATAKA_DISTRICTS.find(
      (d) =>
        d.nameEn.toLowerCase() === districtName.toLowerCase() ||
        d.id.toLowerCase() === districtName.toLowerCase()
    );
    return {
      lat: profile.latitude,
      lon: profile.longitude,
      districtEn: matchedDistrict?.nameEn || districtName,
      districtKn: matchedDistrict?.nameKn || districtName,
      label:
        profile.locality ||
        profile.taluk ||
        matchedDistrict?.nameEn ||
        districtName,
    };
  }

  const candidateDistrict =
    overrides?.originDistrictEn ||
    profile?.preferred_district ||
    profile?.district ||
    "Mandya";

  const matched =
    KARNATAKA_DISTRICTS.find(
      (d) =>
        d.nameEn.toLowerCase() === candidateDistrict.trim().toLowerCase() ||
        d.id.toLowerCase() === candidateDistrict.trim().toLowerCase()
    ) || KARNATAKA_DISTRICTS[0];

  const primaryTaluk = matched.taluks[0];
  return {
    lat: primaryTaluk.lat,
    lon: primaryTaluk.lon,
    districtEn: matched.nameEn,
    districtKn: matched.nameKn,
    label: `${matched.nameEn} (${matched.nameKn})`,
  };
}

function normalizeCropList(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const entry of raw) {
    if (typeof entry !== "string") continue;
    const cleaned = entry.trim();
    const key = cleaned.toLowerCase();
    if (!cleaned || seen.has(key)) continue;
    seen.add(key);
    out.push(cleaned);
  }
  return out;
}

/**
 * Resolves a subscriber's target crops using strict priority:
 * 1) alert_crops (if non-empty)
 * 2) last_searched_crop (if set)
 * 3) existing default fallback (preferred_crop / preferred_commodities / latest saved / Rice)
 */
function resolveSubscriberTargetCrops(params: {
  profile: AlertRecipientProfile;
  availableCommodities: string[];
  latestSavedCommodity?: string;
}): string[] {
  const { profile, availableCommodities, latestSavedCommodity } = params;
  const availableByLower = new Map<string, string>();
  for (const c of availableCommodities) {
    availableByLower.set(c.trim().toLowerCase(), c);
  }

  const resolveAvailable = (candidates: string[]): string[] => {
    const matched: string[] = [];
    const seen = new Set<string>();
    for (const raw of candidates) {
      const canonical = availableByLower.get(raw.trim().toLowerCase());
      if (canonical && !seen.has(canonical)) {
        seen.add(canonical);
        matched.push(canonical);
      }
    }
    return matched;
  };

  // Priority 1: explicit alert_crops
  const explicitCrops = normalizeCropList(profile.alert_crops);
  if (explicitCrops.length > 0) {
    const matchedExplicit = resolveAvailable(explicitCrops);
    if (matchedExplicit.length > 0) return matchedExplicit;
  }

  // Priority 2: last_searched_crop
  const lastSearched =
    typeof profile.last_searched_crop === "string"
      ? profile.last_searched_crop.trim()
      : "";
  if (lastSearched) {
    const matchedLast = resolveAvailable([lastSearched]);
    if (matchedLast.length > 0) return matchedLast;
  }

  // Priority 3: existing default fallback
  const fallbackCandidate =
    profile.preferred_crop?.trim() ||
    profile.preferred_commodities?.[0]?.trim() ||
    latestSavedCommodity?.trim() ||
    (availableCommodities.includes("Rice")
      ? "Rice"
      : availableCommodities[0] || "Rice");

  const matchedFallback = resolveAvailable([fallbackCandidate]);
  if (matchedFallback.length > 0) return matchedFallback;

  if (availableCommodities.includes("Rice")) return ["Rice"];
  return availableCommodities[0] ? [availableCommodities[0]] : [fallbackCandidate];
}

function buildDailyAlertEmailContent(params: {
  farmerName: string;
  crop: string;
  arrivalDate: string;
  originLabel: string;
  quantityQtl: number;
  bestMandi: RankedMandiResult;
  runnerUpMandi?: RankedMandiResult;
  cropHighlights?: Array<{ crop: string; bestMandi: RankedMandiResult }>;
  appUrl: string;
  isTest?: boolean;
}): { subject: string; html: string; text: string } {
  const {
    farmerName,
    crop,
    arrivalDate,
    originLabel,
    quantityQtl,
    bestMandi,
    runnerUpMandi,
    cropHighlights,
    appUrl,
    isTest = false,
  } = params;

  const tKn = getTranslations("kn");
  const tEn = getTranslations("en");
  const hasMultipleCrops = Boolean(cropHighlights && cropHighlights.length > 1);
  const cropDisplayKn = getCropDisplay(crop, "kn");
  const cropDisplayEn = getCropDisplay(crop, "en");
  const cropLabelTextKn = hasMultipleCrops
    ? cropHighlights!
        .map((h) => getCropDisplay(h.crop, "kn").name)
        .join(", ")
    : cropDisplayKn.name;
  const cropLabelTextEn = hasMultipleCrops
    ? cropHighlights!.map((h) => h.crop).join(", ")
    : cropDisplayEn.subname;
  const bestMarketKn = tKn.markets[bestMandi.market] ?? bestMandi.market;
  const bestMarketEn = tEn.markets[bestMandi.market] ?? bestMandi.market;
  const formattedDateKn = formatArrivalDate(arrivalDate, "kn");
  const formattedDateEn = formatArrivalDate(arrivalDate, "en");

  const prefix = isTest ? "[Test Alert] " : "";
  const subjectCropPart = hasMultipleCrops
    ? `${cropHighlights!.map((h) => h.crop).slice(0, 3).join(", ")}${cropHighlights!.length > 3 ? ` +${cropHighlights!.length - 3}` : ""}`
    : crop;
  const subject = `${prefix}KisanBhav: #1 ${bestMarketEn} (${formatINR(bestMandi.netPerQtl)}/Qtl) — ${subjectCropPart} • ${formattedDateEn}`;

  const cleanAppUrl = appUrl.endsWith("/") ? appUrl : `${appUrl}/`;

  const runnerUpText =
    !hasMultipleCrops && runnerUpMandi
      ? `Runner-up: ${runnerUpMandi.market} — ${formatINR(runnerUpMandi.netPerQtl)}/Qtl (${runnerUpMandi.distanceKm} km)`
      : "";

  const multiCropTextLines = hasMultipleCrops
    ? [
        "",
        "ಆಯ್ಕೆ ಮಾಡಿದ ಬೆಳೆಗಳ ಸಾರಾಂಶ / Your Selected Crops:",
        ...cropHighlights!.map((h) => {
          const knName = getCropDisplay(h.crop, "kn").name;
          const mktEn = tEn.markets[h.bestMandi.market] ?? h.bestMandi.market;
          return `- ${knName} (${h.crop}): ${mktEn} — Modal ${formatINR(h.bestMandi.modalPrice)}/Qtl | Net ${formatINR(h.bestMandi.netPerQtl)}/Qtl [${h.bestMandi.arrivalDate}]`;
        }),
      ]
    : [];

  const text = [
    `ನಮಸ್ಕಾರ ${farmerName} / Hello ${farmerName}`,
    isTest
      ? "ಇದು KisanBhav ದೈನಂದಿನ ಇಮೇಲ್ ಪರೀಕ್ಷಾ ಸಂದೇಶವಾಗಿದೆ. (KisanBhav Daily Alert Test)"
      : "ಇಂದಿನ KisanBhav ಮಂಡಿ ನಿವ್ವಳ ಲಾಭ ವರದಿ (Today's KisanBhav Net Profit Report)",
    "",
    `ಬೆಳೆ / Crop: ${cropLabelTextKn}`,
    `ದರ ದಿನಾಂಕ / Arrival Date: ${formattedDateKn} (${formattedDateEn})`,
    `ಮೂಲ ಸ್ಥಳ / Origin: ${originLabel}`,
    `ಪ್ರಮಾಣ / Quantity: ${quantityQtl} Qtl`,
    "",
    `#1 ಅತಿ ಹೆಚ್ಚು ನಿವ್ವಳ ಲಾಭದ ಮಂಡಿ / #1 Highest-Profit APMC: ${bestMarketKn} (${bestMarketEn})`,
    `ಜಿಲ್ಲೆ / District: ${bestMandi.district}`,
    `ದೂರ / Road Distance: ${bestMandi.distanceKm} km`,
    `ಮಾದರಿ ದರ / Modal Price: ${formatINR(bestMandi.modalPrice)}/Qtl`,
    `ಸಾಗಣೆ + ಹಮಾಲಿ ವೆಚ್ಚ / Transport + Hamali: -${formatINR(bestMandi.deductionPerQtl)}/Qtl`,
    `ನಿವ್ವಳ ಲಾಭ / Net Profit: ${formatINR(bestMandi.netPerQtl)}/Qtl (Total: ${formatINR(bestMandi.totalNet)})`,
    runnerUpText,
    ...multiCropTextLines,
    "",
    `Open KisanBhav Dashboard: ${cleanAppUrl}`,
  ]
    .filter(Boolean)
    .join("\n");

  const multiCropTableHtml = hasMultipleCrops
    ? `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin-top:18px;border-collapse:collapse;border:1px solid #E7E0D3;border-radius:14px;overflow:hidden;font-size:13px;">
        <thead>
          <tr style="background-color:#FAF7F0;text-align:left;">
            <th style="padding:10px 12px;border-bottom:2px solid #F59E0B;color:#78350F;">ಬೆಳೆ / Crop</th>
            <th style="padding:10px 12px;border-bottom:2px solid #F59E0B;color:#78350F;">#1 APMC</th>
            <th style="padding:10px 12px;border-bottom:2px solid #F59E0B;color:#78350F;text-align:right;">Net / Qtl</th>
          </tr>
        </thead>
        <tbody>
          ${cropHighlights!
            .map((h, idx) => {
              const knCrop = getCropDisplay(h.crop, "kn").name;
              const mktEn = tEn.markets[h.bestMandi.market] ?? h.bestMandi.market;
              return `<tr style="${idx % 2 === 0 ? "background-color:#FFFFFF;" : "background-color:#FFFDF7;"}">
                <td style="padding:10px 12px;border-bottom:1px solid #E7E0D3;font-weight:700;color:#111827;">
                  ${escapeHtml(knCrop)}
                  <div style="font-size:11px;font-weight:500;color:#6B7280;">${escapeHtml(h.crop)}</div>
                </td>
                <td style="padding:10px 12px;border-bottom:1px solid #E7E0D3;color:#374151;">
                  <strong>${escapeHtml(mktEn)}</strong>
                  <div style="font-size:11px;color:#6B7280;">${escapeHtml(h.bestMandi.district)} • ${escapeHtml(h.bestMandi.arrivalDate)}</div>
                </td>
                <td style="padding:10px 12px;border-bottom:1px solid #E7E0D3;text-align:right;white-space:nowrap;">
                  <strong style="color:#047857;">${escapeHtml(formatINR(h.bestMandi.netPerQtl))}</strong>
                  <div style="font-size:11px;color:#6B7280;">Modal ${escapeHtml(formatINR(h.bestMandi.modalPrice))}</div>
                </td>
              </tr>`;
            })
            .join("")}
        </tbody>
      </table>`
    : "";

  const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${escapeHtml(subject)}</title>
  </head>
  <body style="margin:0;padding:0;background-color:#FAF7F0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,'Noto Sans Kannada',Arial,sans-serif;color:#111827;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#FAF7F0;padding:24px 12px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;background-color:#FFFFFF;border-radius:24px;border:1px solid #E7E0D3;overflow:hidden;box-shadow:0 12px 32px rgba(17,24,39,0.08);">
            <tr>
              <td style="background:linear-gradient(135deg,#FEF3C7 0%,#FDE68A 48%,#FFEDD5 100%);padding:24px 28px;border-bottom:3px solid #F59E0B;">
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                  <tr>
                    <td>
                      <p style="margin:0;font-size:12px;font-weight:700;letter-spacing:0.06em;text-transform:uppercase;color:#92400E;">
                        ಕಿಸಾನ್‌ಭಾವ್ • KisanBhav Daily APMC Alert${isTest ? " (Test)" : ""}
                      </p>
                      <h1 style="margin:8px 0 4px;font-size:22px;line-height:1.3;font-weight:800;color:#111827;">
                        ನಮಸ್ಕಾರ ${escapeHtml(farmerName)} / Hello ${escapeHtml(farmerName)}
                      </h1>
                      <p style="margin:0;font-size:14px;color:#4B5563;">
                        AGMARKNET ನಿವ್ವಳ ಲಾಭ ಸಾರಾಂಶ • Daily Net-Profit Mandi Summary
                      </p>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>

            <tr>
              <td style="padding:24px 28px;">
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#FAF7F0;border:1px solid #E7E0D3;border-radius:16px;padding:14px 16px;margin-bottom:20px;">
                  <tr>
                    <td style="padding:4px 0;font-size:13px;color:#57534E;">
                      <strong>ಬೆಳೆ / Crop:</strong> ${escapeHtml(cropLabelTextKn)} (${escapeHtml(cropLabelTextEn)})
                    </td>
                  </tr>
                  <tr>
                    <td style="padding:4px 0;font-size:13px;color:#57534E;">
                      <strong>ದರ ದಿನಾಂಕ / Arrival Date:</strong> ${escapeHtml(formattedDateKn)} • ${escapeHtml(formattedDateEn)}
                    </td>
                  </tr>
                  <tr>
                    <td style="padding:4px 0;font-size:13px;color:#57534E;">
                      <strong>ಮೂಲ ಸ್ಥಳ / Origin:</strong> ${escapeHtml(originLabel)} • <strong>ಪ್ರಮಾಣ / Qty:</strong> ${quantityQtl} Qtl
                    </td>
                  </tr>
                </table>

                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:linear-gradient(135deg,#FFFBEB 0%,#FFFFFF 60%,#ECFDF5 100%);border:2px solid #F59E0B;border-radius:20px;padding:20px;">
                  <tr>
                    <td>
                      <span style="display:inline-block;background-color:#FEF3C7;border:1px solid #F59E0B;color:#92400E;font-size:11px;font-weight:800;padding:4px 10px;border-radius:999px;text-transform:uppercase;letter-spacing:0.04em;">
                        #1 ಅತಿ ಹೆಚ್ಚು ನಿವ್ವಳ ಲಾಭ • #1 Highest-Profit APMC
                      </span>
                      <h2 style="margin:12px 0 4px;font-size:24px;line-height:1.25;font-weight:800;color:#111827;">
                        ${escapeHtml(bestMarketKn)}
                      </h2>
                      <p style="margin:0 0 16px;font-size:14px;font-weight:600;color:#4B5563;">
                        ${escapeHtml(bestMarketEn)} • ${escapeHtml(bestMandi.district)} • ${bestMandi.distanceKm} km
                      </p>

                      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-collapse:separate;border-spacing:8px 0;margin:0 -8px;">
                        <tr>
                          <td width="50%" style="background-color:#FFFFFF;border:1px solid #E5E7EB;border-radius:14px;padding:12px;">
                            <p style="margin:0;font-size:11px;font-weight:700;color:#6B7280;text-transform:uppercase;">
                              ನಿವ್ವಳ ಲಾಭ / Net Profit
                            </p>
                            <p style="margin:4px 0 0;font-size:22px;font-weight:800;color:#047857;">
                              ${escapeHtml(formatINR(bestMandi.netPerQtl))}/Qtl
                            </p>
                          </td>
                          <td width="50%" style="background-color:#FFFFFF;border:1px solid #E5E7EB;border-radius:14px;padding:12px;">
                            <p style="margin:0;font-size:11px;font-weight:700;color:#6B7280;text-transform:uppercase;">
                              ಒಟ್ಟು ನಿವ್ವಳ ಲಾಭ (${quantityQtl} Qtl)
                            </p>
                            <p style="margin:4px 0 0;font-size:22px;font-weight:800;color:#B45309;">
                              ${escapeHtml(formatINR(bestMandi.totalNet))}
                            </p>
                          </td>
                        </tr>
                      </table>

                      <p style="margin:14px 0 0;font-size:13px;color:#374151;">
                        <strong>ಮಾದರಿ ದರ / Modal Price:</strong> ${escapeHtml(formatINR(bestMandi.modalPrice))}/Qtl &nbsp;|&nbsp;
                        <strong>ಸಾಗಣೆ + ಹಮಾಲಿ / Transport + Hamali:</strong> -${escapeHtml(formatINR(bestMandi.deductionPerQtl))}/Qtl
                      </p>
                    </td>
                  </tr>
                </table>

                ${multiCropTableHtml}

                ${
                  !hasMultipleCrops && runnerUpMandi
                    ? `<p style="margin:16px 0 0;font-size:13px;color:#4B5563;">
                        <strong>#2 ಹತ್ತಿರದ ಪ್ರತಿಸ್ಪರ್ಧಿ ಮಂಡಿ / Runner-up APMC:</strong>
                        ${escapeHtml(runnerUpMandi.market)} (${runnerUpMandi.distanceKm} km) —
                        <strong>${escapeHtml(formatINR(runnerUpMandi.netPerQtl))}/Qtl</strong>
                      </p>`
                    : ""
                }

                <div style="margin-top:24px;text-align:center;">
                  <a href="${escapeHtml(cleanAppUrl)}" style="display:inline-block;background:linear-gradient(90deg,#FBBF24 0%,#F59E0B 60%,#FB923C 100%);color:#111827;text-decoration:none;font-size:15px;font-weight:800;padding:14px 26px;border-radius:999px;border:1px solid #F59E0B;">
                    KisanBhav ಡ್ಯಾಶ್‌ಬೋರ್ಡ್ ತೆರೆಯಿರಿ • Open Live Dashboard →
                  </a>
                </div>
              </td>
            </tr>

            <tr>
              <td style="background-color:#FAF7F0;padding:16px 28px;border-top:1px solid #E7E0D3;text-align:center;font-size:12px;color:#6B7280;">
                AGMARKNET (data.gov.in) ದೈನಂದಿನ ಮಾರುಕಟ್ಟೆ ದರಗಳು • You can turn off Daily Email Alerts anytime inside your KisanBhav dashboard.
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;

  return { subject, html, text };
}

/**
 * Extensible channel dispatcher (email-first via Resend; ready for future SMS/WhatsApp adapters).
 */
export async function deliverDailyFarmerAlert(params: {
  channel: AlertDeliveryChannel;
  toEmail: string;
  subject: string;
  html: string;
  text: string;
}): Promise<{ id: string | null }> {
  if (params.channel !== "email") {
    throw new Error(`Unsupported alert channel: ${params.channel}`);
  }

  const { apiKey, fromEmail } = getResendConfig();

  const resend = new Resend(apiKey);
  const { data, error } = await resend.emails.send({
    from: fromEmail,
    to: [params.toEmail],
    subject: params.subject,
    html: params.html,
    text: params.text,
  });

  if (error) {
    throw new Error(error.message || "Resend delivery failed.");
  }

  return { id: data?.id ?? null };
}

export async function runDailyEmailAlertsCron(): Promise<DailyAlertsRunSummary> {
  if (typeof window !== "undefined") {
    throw new Error("runDailyEmailAlertsCron must only run on the server.");
  }

  const { appUrl } = getResendConfig();
  const admin = createSupabaseAdminClient();
  const arrivalDate = await fetchLatestPublishedArrivalDate(admin);
  if (!arrivalDate) {
    const summary: DailyAlertsRunSummary = {
      sent: 0,
      skipped: 0,
      failed: 0,
      latestDataDate: null,
      arrivalDate: null,
      errors: [{ farmerId: "system", reason: "No valid arrival_date rows found in mandi_prices." }],
    };
    console.log("[daily-alerts] summary", JSON.stringify({
      sent: summary.sent,
      skipped: summary.skipped,
      failed: summary.failed,
      latestDataDate: summary.latestDataDate,
    }));
    return summary;
  }

  let hasLastEmailedColumn = true;
  let profilesResult = await admin
    .from("farmer_profiles")
    .select("*")
    .not("email", "is", null)
    .or(`last_emailed_date.is.null,last_emailed_date.lt.${arrivalDate}`);

  const errors: DailyAlertErrorItem[] = [];

  if (
    profilesResult.error &&
    profilesResult.error.message.toLowerCase().includes("last_emailed_date")
  ) {
    hasLastEmailedColumn = false;
    errors.push({
      farmerId: "system",
      reason:
        "Missing column farmer_profiles.last_emailed_date; run supabase/migrations/add_last_emailed_date_to_farmer_profiles.sql to enable duplicate-email protection.",
    });
    profilesResult = await admin
      .from("farmer_profiles")
      .select("*")
      .not("email", "is", null);
  }

  if (profilesResult.error) {
    throw new Error(
      `Failed loading farmer_profiles: ${profilesResult.error.message}`
    );
  }

  const allCandidateProfiles = (profilesResult.data ?? []) as AlertRecipientProfile[];
  const eligibleProfiles: AlertRecipientProfile[] = [];
  let sent = 0;
  let skipped = 0;
  let failed = 0;

  for (const profile of allCandidateProfiles) {
    const email = profile.email?.trim() || "";
    const optedIn =
      (profile.daily_email_alerts ?? profile.daily_alerts_enabled ?? true) ===
      true;
    const lastEmailedDate = normalizeIsoDate(profile.last_emailed_date);

    if (!email || !optedIn) {
      skipped += 1;
      continue;
    }

    if (lastEmailedDate && lastEmailedDate >= arrivalDate) {
      console.log(
        `[daily-alerts] Skipped: stale/already emailed date ${arrivalDate} (farmerId=${profile.id}, last_emailed_date=${lastEmailedDate})`
      );
      skipped += 1;
      continue;
    }

    eligibleProfiles.push(profile);
  }

  if (eligibleProfiles.length === 0) {
    console.log(
      `[daily-alerts] Skipped: stale/already emailed date ${arrivalDate}`
    );
    const targetTriggers = await processTargetPriceTriggers({
      admin,
      arrivalDate,
      appUrl,
      errors,
    });
    const summary: DailyAlertsRunSummary = {
      sent: 0,
      skipped,
      failed: targetTriggers.failed,
      latestDataDate: arrivalDate,
      arrivalDate,
      errors,
      targetTriggersSent: targetTriggers.sent,
      reason: `Skipped: stale/already emailed date ${arrivalDate}`,
    };
    console.log("[daily-alerts] summary", JSON.stringify({
      sent: summary.sent,
      skipped: summary.skipped,
      failed: summary.failed,
      targetTriggersSent: summary.targetTriggersSent,
      latestDataDate: summary.latestDataDate,
    }));
    return summary;
  }

  const [rows, distanceCtx, savedResult] = await Promise.all([
    fetchRecentMandiRows(admin, arrivalDate),
    fetchMandiDistanceContext(admin),
    admin
      .from("saved_calculations")
      .select(
        "user_id, commodity, quantity_quintals, transport_rate_per_km, hamali_per_qtl, created_at"
      )
      .order("created_at", { ascending: false }),
  ]);

  const latestSavedByUser = new Map<
    string,
    {
      commodity?: string;
      quantity_quintals?: number;
      transport_rate_per_km?: number;
      hamali_per_qtl?: number;
    }
  >();

  for (const item of (savedResult.data ?? []) as Record<string, unknown>[]) {
    const uid = typeof item.user_id === "string" ? item.user_id : "";
    if (!uid || latestSavedByUser.has(uid)) continue;
    latestSavedByUser.set(uid, {
      commodity:
        typeof item.commodity === "string" ? item.commodity : undefined,
      quantity_quintals:
        typeof item.quantity_quintals === "number"
          ? item.quantity_quintals
          : undefined,
      transport_rate_per_km:
        typeof item.transport_rate_per_km === "number"
          ? item.transport_rate_per_km
          : undefined,
      hamali_per_qtl:
        typeof item.hamali_per_qtl === "number"
          ? item.hamali_per_qtl
          : undefined,
    });
  }

  const uniqueMarkets = Array.from(new Set(rows.map((r) => r.market)));
  const availableCommodities = Array.from(new Set(rows.map((r) => r.commodity)));

  for (const profile of eligibleProfiles) {
    const email = profile.email?.trim() || "";

    try {
      const latestSaved = latestSavedByUser.get(profile.id);
      const targetCrops = resolveSubscriberTargetCrops({
        profile,
        availableCommodities,
        latestSavedCommodity: latestSaved?.commodity,
      });
      const targetCropSet = new Set(
        targetCrops.map((crop) => crop.trim().toLowerCase())
      );
      const subscriberRows = rows.filter((row) =>
        targetCropSet.has(row.commodity.trim().toLowerCase())
      );

      if (subscriberRows.length === 0) {
        skipped += 1;
        console.log(
          `[daily-alerts] Skipped: no matching mandi prices for target crops [${targetCrops.join(", ")}] (farmerId=${profile.id})`
        );
        continue;
      }

      const origin = resolveFarmerOrigin(profile);
      const marketDistances = computeFallbackDistances(
        origin.lat,
        origin.lon,
        uniqueMarkets,
        {
          marketDistricts: {
            ...distanceCtx.marketDistricts,
            ...Object.fromEntries(rows.map((r) => [r.market, r.district])),
          },
          dynamicCoords: distanceCtx.dynamicCoords,
          exactOriginMarketDistances: distanceCtx.exactOriginMarketDistances,
          originDistrict: origin.districtEn,
        }
      );

      const quantityQtl =
        latestSaved?.quantity_quintals && latestSaved.quantity_quintals > 0
          ? latestSaved.quantity_quintals
          : DEFAULT_QUANTITY_QTL;
      const ratePerKm =
        latestSaved?.transport_rate_per_km &&
        latestSaved.transport_rate_per_km >= 0
          ? latestSaved.transport_rate_per_km
          : DEFAULT_RATE_PER_KM;
      const hamaliPerQtl =
        latestSaved?.hamali_per_qtl && latestSaved.hamali_per_qtl >= 0
          ? latestSaved.hamali_per_qtl
          : DEFAULT_HAMALI_PER_QTL;

      const cropHighlights: Array<{
        crop: string;
        bestMandi: RankedMandiResult;
        runnerUpMandi?: RankedMandiResult;
      }> = [];

      for (const targetCrop of targetCrops) {
        const rankedForCrop = rankMandisByNetProfit({
          rows: subscriberRows,
          crop: targetCrop,
          variety: "ALL",
          quantityQtl,
          ratePerKm,
          hamaliPerQtl,
          globalMaxDate: arrivalDate,
          marketDistances,
        });
        if (rankedForCrop[0]) {
          cropHighlights.push({
            crop: targetCrop,
            bestMandi: rankedForCrop[0],
            runnerUpMandi: rankedForCrop[1],
          });
        }
      }

      cropHighlights.sort(
        (a, b) => b.bestMandi.netPerQtl - a.bestMandi.netPerQtl
      );

      const topHighlight = cropHighlights[0];
      if (!topHighlight) {
        skipped += 1;
        continue;
      }

      const subscriberDataDate = cropHighlights.reduce((latest, item) => {
        const d = normalizeIsoDate(item.bestMandi.arrivalDate);
        return d && d > latest ? d : latest;
      }, normalizeIsoDate(topHighlight.bestMandi.arrivalDate) ?? arrivalDate);

      const lastEmailedDate = normalizeIsoDate(profile.last_emailed_date);
      if (lastEmailedDate && lastEmailedDate >= subscriberDataDate) {
        console.log(
          `[daily-alerts] Skipped: stale/already emailed date ${subscriberDataDate} (farmerId=${profile.id}, crops=[${targetCrops.join(", ")}], last_emailed_date=${lastEmailedDate})`
        );
        skipped += 1;
        continue;
      }

      const farmerName =
        profile.full_name?.trim() || email.split("@")[0] || "ರೈತರೇ";

      const emailContent = buildDailyAlertEmailContent({
        farmerName,
        crop: topHighlight.crop,
        arrivalDate: subscriberDataDate,
        originLabel: origin.label,
        quantityQtl,
        bestMandi: topHighlight.bestMandi,
        runnerUpMandi:
          cropHighlights.length === 1 ? topHighlight.runnerUpMandi : undefined,
        cropHighlights,
        appUrl,
        isTest: false,
      });

      await deliverDailyFarmerAlert({
        channel: "email",
        toEmail: email,
        subject: emailContent.subject,
        html: emailContent.html,
        text: emailContent.text,
      });

      if (hasLastEmailedColumn) {
        const { error: updateErr } = await admin
          .from("farmer_profiles")
          .update({ last_emailed_date: subscriberDataDate })
          .eq("id", profile.id);

        if (updateErr) {
          errors.push({
            farmerId: profile.id,
            email,
            reason: `Email sent, but failed updating last_emailed_date: ${updateErr.message}`,
          });
        }
      }

      sent += 1;
    } catch (err) {
      failed += 1;
      errors.push({
        farmerId: profile.id,
        email,
        reason: err instanceof Error ? err.message : "Unknown send error",
      });
    }
  }

  const targetTriggers = await processTargetPriceTriggers({
    admin,
    arrivalDate,
    appUrl,
    errors,
  });

  const summary: DailyAlertsRunSummary = {
    sent,
    skipped,
    failed: failed + targetTriggers.failed,
    latestDataDate: arrivalDate,
    arrivalDate,
    errors,
    targetTriggersSent: targetTriggers.sent,
  };
  console.log("[daily-alerts] summary", JSON.stringify({
    sent: summary.sent,
    skipped: summary.skipped,
    failed: summary.failed,
    targetTriggersSent: summary.targetTriggersSent,
    latestDataDate: summary.latestDataDate,
  }));
  return summary;
}

/**
 * Checks optional target_alerts across opted-in farmer_profiles against the
 * latest published arrivalDate rows in mandi_prices.
 * Sends an instant Resend email when modal_price >= target_price_per_qtl
 * and last_triggered_date !== arrivalDate, updating last_triggered_date ONLY
 * after Resend succeeds.
 */
async function processTargetPriceTriggers(params: {
  admin: SupabaseClient;
  arrivalDate: string;
  appUrl: string;
  errors: DailyAlertErrorItem[];
}): Promise<{ sent: number; failed: number }> {
  const { admin, arrivalDate, appUrl, errors } = params;
  const cleanAppUrl = appUrl.endsWith("/") ? appUrl : `${appUrl}/`;

  const profilesRes = await admin
    .from("farmer_profiles")
    .select("*")
    .not("email", "is", null)
    .not("target_alerts", "is", null);

  if (profilesRes.error) {
    if (profilesRes.error.message.toLowerCase().includes("target_alerts")) {
      return { sent: 0, failed: 0 };
    }
    errors.push({
      farmerId: "system",
      reason: `Target trigger profile lookup failed: ${profilesRes.error.message}`,
    });
    return { sent: 0, failed: 0 };
  }

  const profiles = (profilesRes.data ?? []) as AlertRecipientProfile[];
  const profilesWithPending = profiles.filter((p) => {
    const optedIn = (p.daily_email_alerts ?? p.daily_alerts_enabled ?? true) === true;
    if (!optedIn || !p.email?.trim()) return false;
    const targets = sanitizeTargetAlerts(p.target_alerts);
    return targets.some((item) => item.last_triggered_date !== arrivalDate);
  });

  if (profilesWithPending.length === 0) {
    return { sent: 0, failed: 0 };
  }

  // Load latest arrivalDate rows only (paginated beyond 1,000-row cap)
  const latestRows: MandiPriceRow[] = [];
  const pageSize = 1000;
  let offset = 0;
  while (true) {
    const { data, error } = await admin
      .from("mandi_prices")
      .select(
        "arrival_date, district, market, commodity, variety, min_price, max_price, modal_price"
      )
      .eq("arrival_date", arrivalDate)
      .order("modal_price", { ascending: false })
      .range(offset, offset + pageSize - 1);
    if (error || !data || data.length === 0) break;
    for (const raw of data as Record<string, unknown>[]) {
      const normalized = normalizeMandiRow(raw);
      if (normalized) latestRows.push(normalized);
    }
    if (data.length < pageSize) break;
    offset += pageSize;
  }

  if (latestRows.length === 0) return { sent: 0, failed: 0 };

  // Map best modal price row per commodity on arrivalDate
  const bestRowByCrop = new Map<string, MandiPriceRow>();
  for (const row of latestRows) {
    const key = row.commodity.trim().toLowerCase();
    const existing = bestRowByCrop.get(key);
    if (!existing || row.modalPrice > existing.modalPrice) {
      bestRowByCrop.set(key, row);
    }
  }

  let sent = 0;
  let failed = 0;

  for (const profile of profilesWithPending) {
    const email = profile.email!.trim();
    const currentTargets = sanitizeTargetAlerts(profile.target_alerts);
    let updatedAny = false;
    const nextTargets: TargetAlertItem[] = currentTargets.map((item) => ({ ...item }));

    for (let i = 0; i < nextTargets.length; i += 1) {
      const target = nextTargets[i];
      if (target.last_triggered_date === arrivalDate) continue;
      const match = bestRowByCrop.get(target.crop.trim().toLowerCase());
      if (!match || match.modalPrice < target.target_price_per_qtl) continue;

      const knCrop =
        getCropDisplay(match.commodity, "kn").name.split("•")[0]?.trim() ||
        match.commodity;
      const enCrop =
        getCropDisplay(match.commodity, "en").name.split("•")[0]?.trim() ||
        match.commodity;
      const isPerishable = classifyCropPerishability(match.commodity) === "high";
      const farmerName =
        profile.full_name?.trim() || email.split("@")[0] || "Farmer";
      const subject = `KisanBhav Target Price Hit! ${enCrop} reached ${formatINR(match.modalPrice)}/Qtl (${match.market})`;

      const text = [
        `ನಮಸ್ಕಾರ ${farmerName} / Hello ${farmerName},`,
        "",
        `🎯 ಗುರಿ ಬೆಲೆ ತಲುಪಿದೆ! / Target Price Triggered!`,
        `ಬೆಳೆ / Crop: ${knCrop} (${enCrop})`,
        `ಗುರಿ ಬೆಲೆ / Your Target: ${formatINR(target.target_price_per_qtl)}/Qtl`,
        `ಇಂದಿನ ಮಾದರಿ ದರ / Current Modal Price: ${formatINR(match.modalPrice)}/Qtl`,
        `ಮಾರುಕಟ್ಟೆ / APMC Market: ${match.market} (${match.district})`,
        `ದರ ದಿನಾಂಕ / Arrival Date: ${arrivalDate}`,
        isPerishable
          ? "ಈಗಲೇ ಮಾರಾಟ ಮಾಡಿ — ಹತ್ತಿರದ ಮಾರುಕಟ್ಟೆ ಹೋಲಿಸಿ / Sell Now — Compare Nearest Mandis (high perishability crop)."
          : "",
        "",
        `Open KisanBhav Dashboard: ${cleanAppUrl}`,
      ]
        .filter(Boolean)
        .join("\n");

      const html = `<!doctype html>
<html lang="en">
  <head><meta charset="utf-8" /><title>${escapeHtml(subject)}</title></head>
  <body style="margin:0;padding:20px;background:#FAF7F0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,'Noto Sans Kannada',Arial,sans-serif;color:#1F2937;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;margin:0 auto;background:#FFFFFF;border:2px solid #10B981;border-radius:20px;overflow:hidden;">
      <tr>
        <td style="background:#ECFDF5;padding:20px 24px;border-bottom:2px solid #10B981;">
          <p style="margin:0;font-size:11px;font-weight:800;letter-spacing:0.05em;text-transform:uppercase;color:#047857;">
            🎯 ಗುರಿ ಬೆಲೆ ತಲುಪಿದೆ • Target Price Hit
          </p>
          <h1 style="margin:6px 0 0;font-size:20px;font-weight:800;color:#111827;">
            ${escapeHtml(knCrop)} (${escapeHtml(enCrop)}) — ${escapeHtml(formatINR(match.modalPrice))}/Qtl
          </h1>
        </td>
      </tr>
      <tr>
        <td style="padding:20px 24px;font-size:14px;line-height:1.5;">
          <p style="margin:0 0 12px;">ನಮಸ್ಕಾರ ${escapeHtml(farmerName)} / Hello ${escapeHtml(farmerName)},</p>
          <div style="background:#FAF7F0;border:1px solid #E5DFD2;border-radius:12px;padding:12px 14px;font-size:13px;">
            <div><strong>ನಿಮ್ಮ ಗುರಿ / Target Price:</strong> ${escapeHtml(formatINR(target.target_price_per_qtl))}/Qtl</div>
            <div style="margin-top:4px;"><strong>ಮಾದರಿ ದರ / Modal Price:</strong> <strong style="color:#047857;">${escapeHtml(formatINR(match.modalPrice))}/Qtl</strong></div>
            <div style="margin-top:4px;"><strong>ಮಾರುಕಟ್ಟೆ / APMC:</strong> ${escapeHtml(match.market)} (${escapeHtml(match.district)})</div>
            <div style="margin-top:4px;"><strong>ದರ ದಿನಾಂಕ / Date:</strong> ${escapeHtml(arrivalDate)}</div>
          </div>
          ${
            isPerishable
              ? `<p style="margin:14px 0 0;background:#FFF1F2;border:1px solid #FDA4AF;color:#9F1239;border-radius:10px;padding:10px 12px;font-size:12px;font-weight:700;">
                  ಈಗಲೇ ಮಾರಾಟ ಮಾಡಿ — ಹತ್ತಿರದ ಮಾರುಕಟ್ಟೆ ಹೋಲಿಸಿ • Sell Now — Compare Nearest Mandis
                </p>`
              : ""
          }
          <div style="margin-top:20px;text-align:center;">
            <a href="${escapeHtml(cleanAppUrl)}" style="display:inline-block;background:linear-gradient(90deg,#FBBF24,#F59E0B);color:#111827;text-decoration:none;font-weight:800;font-size:14px;padding:12px 24px;border-radius:999px;">
              KisanBhav ತೆರೆಯಿರಿ • Open Dashboard →
            </a>
          </div>
        </td>
      </tr>
    </table>
  </body>
</html>`;

      try {
        await deliverDailyFarmerAlert({
          channel: "email",
          toEmail: email,
          subject,
          html,
          text,
        });
        nextTargets[i] = { ...target, last_triggered_date: arrivalDate };
        updatedAny = true;
        sent += 1;
      } catch (err) {
        failed += 1;
        errors.push({
          farmerId: profile.id,
          email,
          reason: `Target trigger failed for ${target.crop}: ${err instanceof Error ? err.message : "Unknown error"}`,
        });
      }
    }

    if (updatedAny) {
      const { error: updateErr } = await admin
        .from("farmer_profiles")
        .update({ target_alerts: nextTargets })
        .eq("id", profile.id);
      if (updateErr) {
        errors.push({
          farmerId: profile.id,
          email,
          reason: `Target email sent, but failed updating target_alerts: ${updateErr.message}`,
        });
      }
    }
  }

  return { sent, failed };
}

export async function sendTestAlertForAuthenticatedUser(params: {
  userId: string;
  userEmail: string;
  userName?: string | null;
  accessToken?: string;
  overrides?: TestAlertOverrides;
}): Promise<{
  emailId: string | null;
  arrivalDate: string;
  crop: string;
  bestMarket: string;
  netPerQtl: number;
  totalNet: number;
}> {
  const { appUrl } = getResendConfig();

  const { serviceRoleKey } = getSupabaseServerConfig();
  const db = serviceRoleKey
    ? createSupabaseAdminClient()
    : createSupabaseUserScopedClient(params.accessToken || "");
  const arrivalDate = await fetchLatestPublishedArrivalDate(db);
  if (!arrivalDate) {
    throw new Error("No mandi price records are available in Supabase yet.");
  }

  const [rows, distanceCtx, profileRes] = await Promise.all([
    fetchRecentMandiRows(db, arrivalDate),
    fetchMandiDistanceContext(db),
    db.from("farmer_profiles").select("*").eq("id", params.userId).maybeSingle(),
  ]);

  const profile = (profileRes.data as AlertRecipientProfile | null) ?? null;
  const availableCommodities = Array.from(new Set(rows.map((r) => r.commodity)));
  const requestedCrop =
    params.overrides?.crop?.trim() ||
    profile?.preferred_crop?.trim() ||
    profile?.preferred_commodities?.[0]?.trim() ||
    "Rice";

  const resolvedCrop = availableCommodities.includes(requestedCrop)
    ? requestedCrop
    : availableCommodities.includes("Rice")
      ? "Rice"
      : availableCommodities[0] || requestedCrop;

  const origin = resolveFarmerOrigin(profile, params.overrides);
  const uniqueMarkets = Array.from(new Set(rows.map((r) => r.market)));

  const marketDistances = computeFallbackDistances(
    origin.lat,
    origin.lon,
    uniqueMarkets,
    {
      marketDistricts: {
        ...distanceCtx.marketDistricts,
        ...Object.fromEntries(rows.map((r) => [r.market, r.district])),
      },
      dynamicCoords: distanceCtx.dynamicCoords,
      exactOriginMarketDistances: distanceCtx.exactOriginMarketDistances,
      originDistrict: origin.districtEn,
    }
  );

  const quantityQtl =
    typeof params.overrides?.quantityQtl === "number" &&
    params.overrides.quantityQtl > 0
      ? params.overrides.quantityQtl
      : DEFAULT_QUANTITY_QTL;
  const ratePerKm =
    typeof params.overrides?.ratePerKm === "number" &&
    params.overrides.ratePerKm >= 0
      ? params.overrides.ratePerKm
      : DEFAULT_RATE_PER_KM;
  const hamaliPerQtl =
    typeof params.overrides?.hamaliPerQtl === "number" &&
    params.overrides.hamaliPerQtl >= 0
      ? params.overrides.hamaliPerQtl
      : DEFAULT_HAMALI_PER_QTL;

  const ranked = rankMandisByNetProfit({
    rows,
    crop: resolvedCrop,
    variety: params.overrides?.variety?.trim() || "ALL",
    quantityQtl,
    ratePerKm,
    hamaliPerQtl,
    globalMaxDate: arrivalDate,
    marketDistances,
  });

  const bestMandi = ranked[0];
  if (!bestMandi) {
    throw new Error(`No recent market arrivals found for ${resolvedCrop}.`);
  }

  const farmerName =
    params.userName?.trim() ||
    profile?.full_name?.trim() ||
    params.userEmail.split("@")[0] ||
    "ರೈತರೇ";

  const emailContent = buildDailyAlertEmailContent({
    farmerName,
    crop: resolvedCrop,
    arrivalDate,
    originLabel: origin.label,
    quantityQtl,
    bestMandi,
    runnerUpMandi: ranked[1],
    appUrl,
    isTest: true,
  });

  const delivery = await deliverDailyFarmerAlert({
    channel: "email",
    toEmail: params.userEmail,
    subject: emailContent.subject,
    html: emailContent.html,
    text: emailContent.text,
  });

  return {
    emailId: delivery.id,
    arrivalDate,
    crop: resolvedCrop,
    bestMarket: bestMandi.market,
    netPerQtl: bestMandi.netPerQtl,
    totalNet: bestMandi.totalNet,
  };
}

function getSupervisorEmailConfig(): string | null {
  const raw = process.env.KISANBHAV_ADMIN_ALERT_EMAIL?.trim() || "";
  if (!raw) return null;
  if (/[\r\n]/.test(raw) || !raw.includes("@")) {
    throw new Error("KISANBHAV_ADMIN_ALERT_EMAIL is invalid on the server.");
  }
  return raw;
}

function sanitizeOptionalText(raw: unknown, maxLen = 120): string | null {
  if (typeof raw !== "string") return null;
  const cleaned = raw.trim().replace(/[\r\n\t]+/g, " ");
  if (!cleaned) return null;
  return cleaned.slice(0, maxLen);
}

function formatTimestampIST(date: Date): string {
  try {
    return (
      new Intl.DateTimeFormat("en-IN", {
        timeZone: "Asia/Kolkata",
        dateStyle: "medium",
        timeStyle: "medium",
        hour12: true,
      }).format(date) + " IST"
    );
  } catch {
    return date.toISOString();
  }
}

export interface ConfirmAlertCropsResult {
  alertCrops: string[];
  targetAlerts: TargetAlertItem[];
  userEmailSent: boolean;
  supervisorEmailSent: boolean;
  timestampIST: string;
  warnings: string[];
  profile: Record<string, unknown> | null;
}

/**
 * Persists a user's confirmed alert crops (1–3) and optional target_alerts
 * to public.farmer_profiles and dispatches confirmation emails to both the
 * user and KISANBHAV_ADMIN_ALERT_EMAIL.
 */
export async function confirmAlertCropsAndNotify(params: {
  userId: string;
  userEmail: string;
  userName?: string | null;
  accessToken?: string;
  alertCrops: unknown;
  targetAlerts?: unknown;
  originDistrict?: unknown;
  originLabel?: unknown;
}): Promise<ConfirmAlertCropsResult> {
  if (typeof window !== "undefined") {
    throw new Error("confirmAlertCropsAndNotify must only run on the server.");
  }

  const normalizedCrops = sanitizeAlertCrops(params.alertCrops);
  if (!normalizedCrops || normalizedCrops.length === 0) {
    throw new Error("Select between 1 and 3 crops before confirming.");
  }
  if (normalizedCrops.length > MAX_ALERT_CROPS_COUNT) {
    throw new Error(`You can select at most ${MAX_ALERT_CROPS_COUNT} crops.`);
  }

  const allowedKeys = new Set(normalizedCrops.map((c) => c.toLowerCase()));
  const normalizedTargets = sanitizeTargetAlerts(params.targetAlerts).filter(
    (item) => allowedKeys.has(item.crop.toLowerCase())
  );

  const { appUrl } = getResendConfig();
  const cleanAppUrl = appUrl.endsWith("/") ? appUrl : `${appUrl}/`;
  const supervisorEmail = getSupervisorEmailConfig();

  const { serviceRoleKey } = getSupabaseServerConfig();
  const db = serviceRoleKey
    ? createSupabaseAdminClient()
    : createSupabaseUserScopedClient(params.accessToken || "");

  const safeOriginDistrict = sanitizeOptionalText(params.originDistrict);
  const safeOriginLabel = sanitizeOptionalText(params.originLabel);
  const nowIso = new Date().toISOString();
  const timestampIST = formatTimestampIST(new Date());

  // 1) Persist confirmed crops & optional target_alerts in public.farmer_profiles
  const fullPayload: Record<string, unknown> = {
    id: params.userId,
    email: params.userEmail,
    alert_crops: normalizedCrops,
    target_alerts: normalizedTargets,
    daily_email_alerts: true,
    daily_alerts_enabled: true,
    updated_at: nowIso,
  };
  if (params.userName) {
    fullPayload.full_name = sanitizeOptionalText(params.userName);
  }
  if (safeOriginDistrict) {
    fullPayload.preferred_district = safeOriginDistrict;
  }

  let savedProfile: Record<string, unknown> | null = null;
  const warnings: string[] = [];
  const upsertRes = await db
    .from("farmer_profiles")
    .upsert(fullPayload, { onConflict: "id" })
    .select("*")
    .single();

  if (upsertRes.error) {
    const msg = upsertRes.error.message.toLowerCase();
    if (msg.includes("daily_email_alerts") || msg.includes("target_alerts")) {
      const fallbackPayload = { ...fullPayload };
      if (msg.includes("daily_email_alerts")) {
        delete fallbackPayload.daily_email_alerts;
      }
      if (msg.includes("target_alerts")) {
        delete fallbackPayload.target_alerts;
        warnings.push(
          "Missing column farmer_profiles.target_alerts; run supabase/migrations/add_target_alerts_to_farmer_profiles.sql to save target price triggers."
        );
      }
      const retry = await db
        .from("farmer_profiles")
        .upsert(fallbackPayload, { onConflict: "id" })
        .select("*")
        .single();
      if (retry.error) {
        throw new Error(`Failed saving alert crops: ${retry.error.message}`);
      }
      savedProfile = (retry.data as Record<string, unknown>) ?? null;
    } else {
      throw new Error(`Failed saving alert crops: ${upsertRes.error.message}`);
    }
  } else {
    savedProfile = (upsertRes.data as Record<string, unknown>) ?? null;
  }

  const farmerName =
    sanitizeOptionalText(params.userName) ||
    sanitizeOptionalText(savedProfile?.full_name) ||
    params.userEmail.split("@")[0] ||
    "Farmer";

  const locationDisplay =
    safeOriginLabel ||
    safeOriginDistrict ||
    sanitizeOptionalText(savedProfile?.locality) ||
    sanitizeOptionalText(savedProfile?.taluk) ||
    sanitizeOptionalText(savedProfile?.preferred_district) ||
    sanitizeOptionalText(savedProfile?.district) ||
    "Not specified";

  const cropsFormattedList = normalizedCrops.map((crop) => {
    const clean = sanitizeCropName(crop) || crop;
    const kn = getCropDisplay(clean, "kn").name.split("•")[0]?.trim() || clean;
    const en = getCropDisplay(clean, "en").name.split("•")[0]?.trim() || clean;
    return { kn, en, raw: clean };
  });

  // 2) Build User Confirmation Email
  const userSubject = `KisanBhav: Daily Alerts Confirmed (${cropsFormattedList.map((c) => c.en).join(", ")})`;
  const userText = [
    `ನಮಸ್ಕಾರ ${farmerName} / Hello ${farmerName},`,
    "",
    "ನಿಮ್ಮ KisanBhav ದೈನಂದಿನ APMC ಮಂಡಿ ಬೆಲೆ ಅಲರ್ಟ್‌ಗಳು ದೃಢೀಕರಿಸಲ್ಪಟ್ಟಿವೆ ಮತ್ತು ಸಕ್ರಿಯವಾಗಿವೆ.",
    "Your daily KisanBhav APMC mandi price alerts are confirmed and active (6:00 AM IST).",
    "",
    "ಆಯ್ಕೆ ಮಾಡಿದ ಬೆಳೆಗಳು / Selected Crops:",
    ...cropsFormattedList.map((c) => `- ${c.kn} (${c.en})`),
    "",
    `ಸ್ಥಳ / Location: ${locationDisplay}`,
    `ದೃಢೀಕರಿಸಿದ ಸಮಯ / Confirmed At: ${timestampIST}`,
    "",
    `Open KisanBhav Dashboard: ${cleanAppUrl}`,
  ].join("\n");

  const userHtml = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${escapeHtml(userSubject)}</title>
  </head>
  <body style="margin:0;padding:0;background-color:#FAF7F0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,'Noto Sans Kannada',Arial,sans-serif;color:#1F2937;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#FAF7F0;padding:24px 12px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background-color:#FFFFFF;border-radius:20px;border:1px solid #E5DFD2;overflow:hidden;">
            <tr>
              <td style="background:linear-gradient(135deg,#FEF3C7 0%,#FDE68A 60%,#FFEDD5 100%);padding:22px 24px;border-bottom:3px solid #F59E0B;">
                <p style="margin:0;font-size:11px;font-weight:700;letter-spacing:0.05em;text-transform:uppercase;color:#92400E;">
                  ಕಿಸಾನ್‌ಭಾವ್ • KisanBhav Alerts Confirmed
                </p>
                <h1 style="margin:6px 0 2px;font-size:20px;font-weight:800;color:#111827;">
                  ನಮಸ್ಕಾರ ${escapeHtml(farmerName)} / Hello ${escapeHtml(farmerName)}
                </h1>
                <p style="margin:0;font-size:13px;color:#4B5563;">
                  ದೈನಂದಿನ ಬೆಳಿಗ್ಗೆ 6:00 ಗಂಟೆಯ APMC ಇಮೇಲ್ ಅಲರ್ಟ್‌ಗಳು ಸಕ್ರಿಯವಾಗಿವೆ • Daily 6:00 AM IST alerts active
                </p>
              </td>
            </tr>
            <tr>
              <td style="padding:22px 24px;">
                <p style="margin:0 0 10px;font-size:13px;font-weight:700;color:#1F2937;">
                  ಆಯ್ಕೆ ಮಾಡಿದ ಬೆಳೆಗಳು / Selected Crops (${cropsFormattedList.length}):
                </p>
                <ul style="margin:0 0 18px;padding-left:20px;font-size:14px;color:#111827;">
                  ${cropsFormattedList
                    .map(
                      (c) =>
                        `<li style="margin:4px 0;"><strong>${escapeHtml(c.kn)}</strong> <span style="color:#6B7280;">(${escapeHtml(c.en)})</span></li>`
                    )
                    .join("")}
                </ul>
                <div style="background-color:#FAF7F0;border:1px solid #E5DFD2;border-radius:12px;padding:12px 14px;font-size:12px;color:#4B5563;">
                  <div><strong>ಸ್ಥಳ / Location:</strong> ${escapeHtml(locationDisplay)}</div>
                  <div style="margin-top:4px;"><strong>ಸಮಯ / Confirmed At:</strong> ${escapeHtml(timestampIST)}</div>
                </div>
                <div style="margin-top:20px;text-align:center;">
                  <a href="${escapeHtml(cleanAppUrl)}" style="display:inline-block;background:linear-gradient(90deg,#FBBF24 0%,#F59E0B 65%,#FB923C 100%);color:#111827;text-decoration:none;font-size:14px;font-weight:800;padding:12px 24px;border-radius:999px;border:1px solid #F59E0B;">
                    KisanBhav ಡ್ಯಾಶ್‌ಬೋರ್ಡ್ ತೆರೆಯಿರಿ • Open Dashboard →
                  </a>
                </div>
              </td>
            </tr>
            <tr>
              <td style="background-color:#FAF7F0;padding:14px 24px;border-top:1px solid #E5DFD2;text-align:center;font-size:11px;color:#6B7280;">
                KisanBhav • You can update or pause your daily alerts anytime from the dashboard.
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;

  // 3) Dispatch user + supervisor emails in parallel
  const userEmailPromise = deliverDailyFarmerAlert({
    channel: "email",
    toEmail: params.userEmail,
    subject: userSubject,
    html: userHtml,
    text: userText,
  });

  const supervisorEmailPromise = supervisorEmail
    ? (() => {
        const supSubject = `[KisanBhav] Alert Crops Confirmed — ${farmerName} (${cropsFormattedList.map((c) => c.en).join(", ")})`;
        const supText = [
          "KisanBhav Supervisor Notification — Alert Preferences Confirmed",
          "",
          `User Name : ${farmerName}`,
          `User Email: ${params.userEmail}`,
          `Location  : ${locationDisplay}`,
          `Crops (${cropsFormattedList.length}): ${cropsFormattedList.map((c) => `${c.en} (${c.kn})`).join(", ")}`,
          `Timestamp : ${timestampIST}`,
        ].join("\n");
        const supHtml = `<!doctype html>
<html lang="en">
  <head><meta charset="utf-8" /><title>${escapeHtml(supSubject)}</title></head>
  <body style="margin:0;padding:20px;background-color:#FAF7F0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,'Noto Sans Kannada',Arial,sans-serif;color:#1F2937;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;margin:0 auto;background:#FFFFFF;border:1px solid #E5DFD2;border-radius:16px;overflow:hidden;">
      <tr>
        <td style="background:#1B5E20;color:#FFFFFF;padding:16px 20px;">
          <p style="margin:0;font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.05em;color:#FDE68A;">Supervisor Notification</p>
          <h2 style="margin:4px 0 0;font-size:18px;font-weight:800;">User Confirmed Daily Alert Crops</h2>
        </td>
      </tr>
      <tr>
        <td style="padding:18px 20px;font-size:13px;line-height:1.6;">
          <p style="margin:0 0 6px;"><strong>Name:</strong> ${escapeHtml(farmerName)}</p>
          <p style="margin:0 0 6px;"><strong>Email:</strong> ${escapeHtml(params.userEmail)}</p>
          <p style="margin:0 0 6px;"><strong>District / Location:</strong> ${escapeHtml(locationDisplay)}</p>
          <p style="margin:0 0 6px;"><strong>Timestamp:</strong> ${escapeHtml(timestampIST)}</p>
          <p style="margin:12px 0 6px;"><strong>Selected Crops (${cropsFormattedList.length}):</strong></p>
          <ul style="margin:0;padding-left:20px;">
            ${cropsFormattedList.map((c) => `<li><strong>${escapeHtml(c.en)}</strong> — ${escapeHtml(c.kn)}</li>`).join("")}
          </ul>
        </td>
      </tr>
    </table>
  </body>
</html>`;
        return deliverDailyFarmerAlert({
          channel: "email",
          toEmail: supervisorEmail,
          subject: supSubject,
          html: supHtml,
          text: supText,
        });
      })()
    : null;

  const userRes = await Promise.allSettled([userEmailPromise]);
  let userEmailSent = false;
  if (userRes[0].status === "fulfilled") {
    userEmailSent = true;
  } else {
    warnings.push(
      `User email failed: ${userRes[0].reason instanceof Error ? userRes[0].reason.message : "Unknown error"}`
    );
  }

  let supervisorEmailSent = false;
  if (supervisorEmailPromise) {
    const supRes = await Promise.allSettled([supervisorEmailPromise]);
    if (supRes[0].status === "fulfilled") {
      supervisorEmailSent = true;
    } else {
      warnings.push(
        `Supervisor email failed: ${supRes[0].reason instanceof Error ? supRes[0].reason.message : "Unknown error"}`
      );
    }
  } else {
    warnings.push("KISANBHAV_ADMIN_ALERT_EMAIL is not configured on the server.");
  }

  if (!userEmailSent && !supervisorEmailSent) {
    throw new Error(warnings.join(" | ") || "Failed sending confirmation emails.");
  }

  return {
    alertCrops: normalizedCrops,
    targetAlerts: normalizedTargets,
    userEmailSent,
    supervisorEmailSent,
    timestampIST,
    warnings,
    profile: savedProfile,
  };
}
