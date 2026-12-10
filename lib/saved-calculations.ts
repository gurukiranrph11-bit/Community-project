import { getSupabaseClient } from "@/lib/supabase";

export interface SavedCalculation {
  id: string;
  user_id: string;
  commodity: string;
  variety: string | null;
  quantity_quintals: number;
  transport_rate_per_km: number;
  hamali_per_qtl: number;
  best_market: string;
  net_profit_per_qtl: number;
  total_net_profit: number;
  created_at: string;
}

export interface NewSavedCalculationInput {
  user_id: string;
  commodity: string;
  variety: string;
  quantity_quintals: number;
  transport_rate_per_km: number;
  hamali_per_qtl: number;
  best_market: string;
  net_profit_per_qtl: number;
  total_net_profit: number;
}

export async function fetchSavedCalculations(
  userId: string
): Promise<SavedCalculation[]> {
  const supabase = getSupabaseClient();
  if (!supabase || !userId) return [];

  const { data, error } = await supabase
    .from("saved_calculations")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });

  if (error || !data) return [];

  return (data as Record<string, unknown>[]).map((row) => ({
    id: String(row.id ?? ""),
    user_id: String(row.user_id ?? ""),
    commodity: String(row.commodity ?? ""),
    variety: row.variety ? String(row.variety) : null,
    quantity_quintals: Number(row.quantity_quintals ?? 10),
    transport_rate_per_km: Number(row.transport_rate_per_km ?? 0.3),
    hamali_per_qtl: Number(row.hamali_per_qtl ?? 25),
    best_market: String(row.best_market ?? ""),
    net_profit_per_qtl: Number(row.net_profit_per_qtl ?? 0),
    total_net_profit: Number(row.total_net_profit ?? 0),
    created_at: String(row.created_at ?? ""),
  }));
}

export async function insertSavedCalculation(
  payload: NewSavedCalculationInput
): Promise<{ data: SavedCalculation | null; error: string | null }> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    return { data: null, error: "Supabase is not configured." };
  }

  const { data, error } = await supabase
    .from("saved_calculations")
    .insert(payload)
    .select("*")
    .single();

  if (error || !data) {
    return {
      data: null,
      error: error?.message ?? "Could not save calculation.",
    };
  }

  const row = data as Record<string, unknown>;
  return {
    data: {
      id: String(row.id ?? ""),
      user_id: String(row.user_id ?? ""),
      commodity: String(row.commodity ?? ""),
      variety: row.variety ? String(row.variety) : null,
      quantity_quintals: Number(row.quantity_quintals ?? 10),
      transport_rate_per_km: Number(row.transport_rate_per_km ?? 0.3),
      hamali_per_qtl: Number(row.hamali_per_qtl ?? 25),
      best_market: String(row.best_market ?? ""),
      net_profit_per_qtl: Number(row.net_profit_per_qtl ?? 0),
      total_net_profit: Number(row.total_net_profit ?? 0),
      created_at: String(row.created_at ?? ""),
    },
    error: null,
  };
}

export async function removeSavedCalculation(
  id: string
): Promise<{ error: string | null }> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    return { error: "Supabase is not configured." };
  }

  const { error } = await supabase
    .from("saved_calculations")
    .delete()
    .eq("id", id);

  return { error: error ? error.message : null };
}
