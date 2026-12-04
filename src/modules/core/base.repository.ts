import type { PostgrestError, SupabaseClient } from "@supabase/supabase-js";

/**
 * Every repository extends this. Repositories ONLY talk to Supabase —
 * no auth checks, no validation (that lives in services).
 */
export abstract class BaseRepository {
  constructor(protected readonly db: SupabaseClient) {}

  protected unwrap<T>(result: { data: T | null; error: PostgrestError | null }): T {
    if (result.error) throw new Error(`[db] ${result.error.message}`);
    return result.data as T;
  }

  protected unwrapMaybe<T>(result: {
    data: T | null;
    error: PostgrestError | null;
  }): T | null {
    if (result.error) throw new Error(`[db] ${result.error.message}`);
    return result.data;
  }
}
