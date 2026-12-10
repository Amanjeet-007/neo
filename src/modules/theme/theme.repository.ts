import type { PostgrestError } from "@supabase/supabase-js";
import { AppError } from "@/lib/action-result";
import { BaseRepository } from "@/modules/core/base.repository";

/** The table does not exist yet (migration 0004 not run). */
const isMissingTable = (error: PostgrestError | null) => error?.code === "PGRST205" || error?.code === "42P01";

export class SettingsRepository extends BaseRepository {
  /** Null when the setting (or the whole table) is not there yet. */
  async get(key: string): Promise<string | null> {
    const result = await this.db.from("site_settings").select("value").eq("key", key).maybeSingle();
    if (isMissingTable(result.error)) return null;
    return this.unwrapMaybe<{ value: string }>(result)?.value ?? null;
  }

  /** Several settings at once, as { key: value }. Empty when the table is not there yet. */
  async getMany(keys: string[]): Promise<Record<string, string>> {
    const result = await this.db.from("site_settings").select("key, value").in("key", keys);
    if (isMissingTable(result.error)) return {};
    const rows = this.unwrap<{ key: string; value: string }[]>(result);
    return Object.fromEntries(rows.map((r) => [r.key, r.value]));
  }

  async set(key: string, value: string): Promise<void> {
    const result = await this.db.from("site_settings").upsert({ key, value }, { onConflict: "key" });
    if (isMissingTable(result.error)) {
      throw new AppError("Run supabase/migrations/0004_site_settings.sql in the Supabase SQL editor first.");
    }
    this.unwrapMaybe(result);
  }
}
