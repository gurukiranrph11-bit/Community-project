import { getSupabaseClient } from "@/lib/supabase";
import {
  sanitizeTargetAlerts,
  type TargetAlertItem,
} from "@/lib/price-intelligence";

export type { TargetAlertItem };

export const ALL_16_COMMODITIES: string[] = [
  "Banana",
  "Beans",
  "Copra",
  "Coriander(Leaves)",
  "Cotton",
  "Ground Nut Seed",
  "Maize",
  "Onion",
  "Paddy(Common)",
  "Ragi(Finger Millet)",
  "Red gram/Arhar/Tur(whole)",
  "Rice",
  "Sesamum(Sesame,Gingelly,Til)",
  "Tamarind Fruit",
  "Tomato",
  "Wheat",
];

export interface FarmerProfile {
  id: string;
  phone: string | null;
  email: string | null;
  full_name: string | null;
  preferred_district: string | null;
  preferred_crop?: string | null;
  daily_email_alerts?: boolean;
  latitude?: number | null;
  longitude?: number | null;
  district?: string | null;
  taluk?: string | null;
  locality?: string | null;
  preferred_commodities: string[];
  daily_alerts_enabled: boolean;
  last_emailed_date?: string | null;
  last_searched_crop?: string | null;
  alert_crops?: string[] | null;
  target_alerts?: TargetAlertItem[] | null;
  preferred_language: "kn" | "en";
  updated_at: string;
}

export interface FarmerProfileUpsertInput {
  id: string;
  phone?: string | null;
  email?: string | null;
  full_name?: string | null;
  preferred_district?: string | null;
  preferred_crop?: string | null;
  daily_email_alerts?: boolean;
  latitude?: number | null;
  longitude?: number | null;
  district?: string | null;
  taluk?: string | null;
  locality?: string | null;
  preferred_commodities: string[];
  daily_alerts_enabled: boolean;
  last_searched_crop?: string | null;
  alert_crops?: string[] | null;
  target_alerts?: TargetAlertItem[] | null;
  preferred_language: "kn" | "en";
}

const MAX_CROP_NAME_LENGTH = 80;
export const MAX_ALERT_CROPS_COUNT = 3;

export function sanitizeCropName(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const cleaned = raw.trim().replace(/[\r\n\t]+/g, " ");
  if (!cleaned || cleaned.length > MAX_CROP_NAME_LENGTH) return null;
  return cleaned;
}

export function sanitizeAlertCrops(raw: unknown): string[] | null {
  if (!Array.isArray(raw)) return null;
  const unique = new Set<string>();
  for (const item of raw) {
    const cleaned = sanitizeCropName(item);
    if (cleaned) unique.add(cleaned);
    if (unique.size >= MAX_ALERT_CROPS_COUNT) break;
  }
  return unique.size > 0 ? Array.from(unique) : null;
}

export async function updateLastSearchedCrop(
  userId: string,
  crop: string
): Promise<{ error: string | null }> {
  const supabase = getSupabaseClient();
  const cleanedCrop = sanitizeCropName(crop);
  if (!supabase || !userId || !cleanedCrop) {
    return { error: null };
  }

  const { error } = await supabase.from("farmer_profiles").upsert(
    {
      id: userId,
      last_searched_crop: cleanedCrop,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "id" }
  );

  if (error) {
    return { error: error.message };
  }

  return { error: null };
}

export async function updateAlertCrops(
  userId: string,
  alertCrops: string[] | null
): Promise<{ data: FarmerProfile | null; error: string | null }> {
  const supabase = getSupabaseClient();
  if (!supabase || !userId) {
    return { data: null, error: "Supabase is not configured." };
  }

  const normalized = sanitizeAlertCrops(alertCrops);

  const { data, error } = await supabase
    .from("farmer_profiles")
    .upsert(
      {
        id: userId,
        alert_crops: normalized,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "id" }
    )
    .select("*")
    .single();

  if (error) {
    return { data: null, error: error.message };
  }

  return { data: data as FarmerProfile, error: null };
}

export async function updateTargetAlerts(
  userId: string,
  targetAlerts: TargetAlertItem[]
): Promise<{ data: FarmerProfile | null; error: string | null }> {
  const supabase = getSupabaseClient();
  if (!supabase || !userId) {
    return { data: null, error: "Supabase is not configured." };
  }

  const normalized = sanitizeTargetAlerts(targetAlerts);

  const { data, error } = await supabase
    .from("farmer_profiles")
    .upsert(
      {
        id: userId,
        target_alerts: normalized,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "id" }
    )
    .select("*")
    .single();

  if (error) {
    return { data: null, error: error.message };
  }

  return { data: data as FarmerProfile, error: null };
}

export async function fetchFarmerProfile(
  userId: string
): Promise<FarmerProfile | null> {
  const supabase = getSupabaseClient();
  if (!supabase || !userId) return null;

  const { data, error } = await supabase
    .from("farmer_profiles")
    .select("*")
    .eq("id", userId)
    .maybeSingle();

  if (error || !data) {
    return null;
  }

  return data as FarmerProfile;
}

export async function upsertFarmerProfile(
  input: FarmerProfileUpsertInput
): Promise<{ data: FarmerProfile | null; error: string | null }> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    return { data: null, error: "Supabase is not configured." };
  }

  const resolvedDailyAlerts =
    input.daily_email_alerts ?? input.daily_alerts_enabled;

  const basePayload: Record<string, unknown> = {
    id: input.id,
    phone: input.phone?.trim() || null,
    email: input.email?.trim() || null,
    full_name: input.full_name?.trim() || null,
    preferred_district: input.preferred_district?.trim() || null,
    preferred_commodities: input.preferred_commodities,
    daily_alerts_enabled: resolvedDailyAlerts,
    preferred_language: input.preferred_language,
    updated_at: new Date().toISOString(),
  };

  const fullPayload: Record<string, unknown> = {
    ...basePayload,
    daily_email_alerts: resolvedDailyAlerts,
  };
  if (input.preferred_crop !== undefined) {
    fullPayload.preferred_crop = sanitizeCropName(input.preferred_crop);
  }
  if (input.last_searched_crop !== undefined) {
    fullPayload.last_searched_crop = sanitizeCropName(input.last_searched_crop);
  }
  if (input.alert_crops !== undefined) {
    fullPayload.alert_crops = sanitizeAlertCrops(input.alert_crops);
  }
  if (input.target_alerts !== undefined) {
    fullPayload.target_alerts = sanitizeTargetAlerts(input.target_alerts);
  }
  if (typeof input.latitude === "number" && Number.isFinite(input.latitude)) {
    fullPayload.latitude = input.latitude;
  }
  if (typeof input.longitude === "number" && Number.isFinite(input.longitude)) {
    fullPayload.longitude = input.longitude;
  }
  if (input.district !== undefined) {
    fullPayload.district = input.district?.trim() || null;
  }
  if (input.taluk !== undefined) {
    fullPayload.taluk = input.taluk?.trim() || null;
  }
  if (input.locality !== undefined) {
    fullPayload.locality = input.locality?.trim() || null;
  }

  const { data, error } = await supabase
    .from("farmer_profiles")
    .upsert(fullPayload, { onConflict: "id" })
    .select("*")
    .single();

  if (error) {
    const msg = error.message.toLowerCase();
    const isMissingOptionalColumn =
      msg.includes("latitude") ||
      msg.includes("longitude") ||
      msg.includes("locality") ||
      msg.includes("district") ||
      msg.includes("taluk") ||
      msg.includes("daily_email_alerts") ||
      msg.includes("preferred_crop") ||
      msg.includes("last_searched_crop") ||
      msg.includes("alert_crops") ||
      msg.includes("target_alerts") ||
      msg.includes("schema cache");

    if (isMissingOptionalColumn) {
      const retry = await supabase
        .from("farmer_profiles")
        .upsert(basePayload, { onConflict: "id" })
        .select("*")
        .single();
      if (!retry.error) {
        return { data: retry.data as FarmerProfile, error: null };
      }
      return { data: null, error: retry.error.message };
    }

    return { data: null, error: error.message };
  }

  return { data: data as FarmerProfile, error: null };
}
