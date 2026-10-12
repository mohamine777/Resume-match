import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "./types";

let cached: SupabaseClient<Database> | null = null;

/**
 * Service-role client — bypasses RLS. ONLY use on server-side code
 * for privileged operations (e.g. validating file ownership when the
 * anon key path cannot). Never import this from browser code.
 */
export function getSupabaseAdmin(): SupabaseClient<Database> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceKey) {
    throw new Error(
      "SUPABASE_SERVICE_ROLE_KEY is not set (server-only). " +
        "Find it in Supabase Dashboard → Project Settings → API → service_role."
    );
  }

  if (!cached) {
    cached = createClient<Database>(url, serviceKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  return cached;
}
