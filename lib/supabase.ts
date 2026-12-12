import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const DEFAULT_SUPABASE_URL = "https://dizvrwjwlvviuxuwbkyp.supabase.co";
const DEFAULT_SUPABASE_ANON_KEY =
  "sb_publishable_w-m-9irllAzYvUukj6Pi-g_ONwDtfNe";

let cachedBrowserClient: SupabaseClient | null = null;

/**
 * Returns a Supabase client configured for OAuth URL session detection and
 * automatic session persistence in the browser.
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

  if (typeof window === "undefined") {
    return createClient(url, anonKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
    });
  }

  if (!cachedBrowserClient) {
    cachedBrowserClient = createClient(url, anonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    });
  }

  return cachedBrowserClient;
}
