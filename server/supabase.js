import { createClient } from "@supabase/supabase-js";
import { SUPABASE_URL, SUPABASE_SERVICE_KEY, isSupabaseEnabled } from "./config.js";

let client = null;

// Lazy singleton: only created when SUPABASE_URL + SUPABASE_SERVICE_KEY are
// configured, so local development keeps using the SQLite database.
export function getSupabase() {
  if (!isSupabaseEnabled) return null;
  if (!client) {
    client = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY, {
      auth: { persistSession: false, autoRefreshToken: false },
      db: { schema: "public" },
      global: { headers: { "X-Client-Info": "portfolio-admin" } },
    });
  }
  return client;
}

export function isSupabaseConfigured() {
  return isSupabaseEnabled;
}
