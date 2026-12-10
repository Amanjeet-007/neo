import { BaseRepository } from "@/modules/core/base.repository";
import type { AppUser } from "./users.types";

const TABLE = "app_users";

export class UsersRepository extends BaseRepository {
  /** Adds or refreshes people. `last_seen_at` moves only when asked, so a backfill does not fake activity. */
  async upsertMany(rows: (Omit<AppUser, "last_seen_at"> & { last_seen_at?: string })[]): Promise<void> {
    if (rows.length === 0) return;
    this.unwrapMaybe(await this.db.from(TABLE).upsert(rows, { onConflict: "id" }));
  }

  async list(limit: number): Promise<AppUser[]> {
    return this.unwrap(
      await this.db.from(TABLE).select("*").order("joined_at", { ascending: false, nullsFirst: false }).limit(limit),
    );
  }

  async count(admins = false): Promise<number> {
    let q = this.db.from(TABLE).select("id", { count: "exact", head: true });
    if (admins) q = q.eq("is_admin", true);
    const res = await q;
    if (res.error) throw new Error(`[db] ${res.error.message}`);
    return res.count ?? 0;
  }

  async byIds(ids: string[]): Promise<AppUser[]> {
    if (ids.length === 0) return [];
    return this.unwrap(await this.db.from(TABLE).select("*").in("id", ids));
  }
}
