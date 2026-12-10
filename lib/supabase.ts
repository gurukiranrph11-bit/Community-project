import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const DEFAULT_SUPABASE_URL = "https://dizvrwjwlvviuxuwbkyp.supabase.co";
const DEFAULT_SUPABASE_ANON_KEY =
  "sb_publishable_w-m-9irllAzYvUukj6Pi-g_ONwDtfNe";

let cachedClient: SupabaseClient | null = null;

/**
 * Returns a browser/server Supabase client using environment overrides or
 * the configured KisanBhav Supabase project credentials.
 */
export function getSupabaseClient(): SupabaseClient | null {
  const url =
    process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() || DEFAULT_SUPABASE_URL;
  const anonKey =
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() ||
    DEFAULT_SUPABASE_ANON_KEY;

  if (!url || !anonKey) {
    return null;
  }

  if (!cachedClient) {
    cachedClient = createClient(url, anonKey);
  }

  return cachedClient;
}
