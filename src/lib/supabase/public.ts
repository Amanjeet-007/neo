import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { getSupabasePublicConfig } from "@/config/env";

/**
 * Publishable-key client. Safe in browser + server.
 * Row Level Security only allows public reads (published projects, chat, active plans).
 */
let browserClient: SupabaseClient | null = null;

export function getPublicClient(): SupabaseClient {
  const { url, key } = getSupabasePublicConfig();
  if (typeof window === "undefined") {
    return createClient(url, key, { auth: { persistSession: false } });
  }
  browserClient ??= createClient(url, key, { auth: { persistSession: false } });
  return browserClient;
}
