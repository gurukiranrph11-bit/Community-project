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
  preferred_commodities: string[];
  daily_alerts_enabled: boolean;
  preferred_language: "kn" | "en";
  updated_at: string;
}

export interface FarmerProfileUpsertInput {
  id: string;
  phone?: string | null;
  email?: string | null;
  full_name?: string | null;
  preferred_district?: string | null;
  preferred_commodities: string[];
  daily_alerts_enabled: boolean;
  preferred_language: "kn" | "en";
}

/**
 * Formats an Indian phone number as `+91 ••••• 4642` for navbar/profile display.
 */
export function maskIndianPhone(rawPhone?: string | null): string {
  if (!rawPhone) return "";
  const digits = rawPhone.replace(/\D/g, "");
  if (digits.length < 4) return rawPhone;
  const last4 = digits.slice(-4);
  return `+91 ••••• ${last4}`;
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

  const payload = {
    id: input.id,
    phone: input.phone?.trim() || null,
    email: input.email?.trim() || null,
    full_name: input.full_name?.trim() || null,
    preferred_district: input.preferred_district?.trim() || null,
    preferred_commodities: input.preferred_commodities,
    daily_alerts_enabled: input.daily_alerts_enabled,
    preferred_language: input.preferred_language,
    updated_at: new Date().toISOString(),
  };

  const { data, error } = await supabase
    .from("farmer_profiles")
    .upsert(payload, { onConflict: "id" })
    .select("*")
    .single();

  if (error) {
    return { data: null, error: error.message };
  }

  return { data: data as FarmerProfile, error: null };
}
