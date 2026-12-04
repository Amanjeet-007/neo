import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { getServerEnv, getSupabasePublicConfig } from "@/config/env";

/**
 * Secret-key client — bypasses RLS. Only used inside server actions / services
 * AFTER the Clerk auth check has passed.
 */
export function getAdminClient(): SupabaseClient {
  const { url } = getSupabasePublicConfig();
  const { supabaseSecretKey } = getServerEnv();
  return createClient(url, supabaseSecretKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
