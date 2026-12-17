import { createClient } from "@supabase/supabase-js";

/**
 * Supabase client with the service role / secret key. Bypasses RLS — use ONLY
 * in server actions after checking that the caller is an admin.
 * The key has no NEXT_PUBLIC_ prefix, so Next.js never sends it to the browser.
 */
export function createAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key || key.startsWith("OVDE_")) return null; // placeholder not replaced yet

  return createClient(url, key, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}
