import { getSupabaseClient } from "@/lib/supabase";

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
  preferred_language: "kn" | "en";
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
    fullPayload.preferred_crop = input.preferred_crop?.trim() || null;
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
