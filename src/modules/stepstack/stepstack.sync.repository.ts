import { BaseRepository } from "@/modules/core/base.repository";
import type { SyncRoadmapRow, SyncState } from "./stepstack.types";

/** Postgres "unique violation": someone else created the row first. */
const UNIQUE_VIOLATION = "23505";

/** The stepstack_roadmaps and stepstack_state tables (supabase/migrations/0008_stepstack_sync.sql). */
export class StepstackSyncRepository extends BaseRepository {
  async roadmaps(userId: string): Promise<SyncRoadmapRow[]> {
    return this.unwrap(
      await this.db.from("stepstack_roadmaps").select("id, data, updated_at, deleted").eq("user_id", userId),
    ) as SyncRoadmapRow[];
  }

  /** One roadmap, or null when it is not there. */
  async roadmap(userId: string, id: string): Promise<SyncRoadmapRow | null> {
    return this.unwrapMaybe(
      await this.db
        .from("stepstack_roadmaps")
        .select("id, data, updated_at, deleted")
        .eq("user_id", userId)
        .eq("id", id)
        .maybeSingle<SyncRoadmapRow>(),
    );
  }

  /** Saves a change made on the web, only if the roadmap was not changed since `oldTime` (a browser may have synced). */
  async updateRoadmapIfUnchanged(
    userId: string,
    id: string,
    data: Record<string, unknown>,
    newTime: number,
    oldTime: number,
  ): Promise<boolean> {
    const rows = this.unwrap(
      await this.db
        .from("stepstack_roadmaps")
        .update({ data, updated_at: newTime })
        .eq("user_id", userId)
        .eq("id", id)
        .eq("updated_at", oldTime)
        .eq("deleted", false)
        .select("id"),
    ) as { id: string }[];
    return rows.length > 0;
  }

  /** When each of these roadmaps was last changed, as stored now. */
  async roadmapTimes(userId: string, ids: string[]): Promise<Map<string, number>> {
    if (ids.length === 0) return new Map();
    const rows = this.unwrap(
      await this.db.from("stepstack_roadmaps").select("id, updated_at").eq("user_id", userId).in("id", ids),
    ) as Pick<SyncRoadmapRow, "id" | "updated_at">[];
    return new Map(rows.map((r) => [r.id, Number(r.updated_at)]));
  }

  async upsertRoadmaps(userId: string, rows: SyncRoadmapRow[]): Promise<void> {
    if (rows.length === 0) return;
    this.unwrapMaybe(
      await this.db
        .from("stepstack_roadmaps")
        .upsert(rows.map((r) => ({ user_id: userId, ...r })), { onConflict: "user_id,id" }),
    );
  }

  async state(userId: string): Promise<SyncState | null> {
    return this.unwrapMaybe(
      await this.db.from("stepstack_state").select("data, version").eq("user_id", userId).maybeSingle<SyncState>(),
    );
  }

  /** The synced document with when it was last written, for the web dashboard. */
  async stateWithTime(userId: string): Promise<{ data: Record<string, unknown>; updated_at: string } | null> {
    return this.unwrapMaybe(
      await this.db
        .from("stepstack_state")
        .select("data, updated_at")
        .eq("user_id", userId)
        .maybeSingle<{ data: Record<string, unknown>; updated_at: string }>(),
    );
  }

  /** The first write. False when another browser created it a moment earlier. */
  async insertState(userId: string, data: Record<string, unknown>): Promise<boolean> {
    const res = await this.db.from("stepstack_state").insert({ user_id: userId, data, version: 1 });
    if (res.error?.code === UNIQUE_VIOLATION) return false;
    this.unwrapMaybe(res);
    return true;
  }

  /** Writes only if nobody changed it since `baseVersion`. Returns the new version, or null when it had changed. */
  async updateState(userId: string, data: Record<string, unknown>, baseVersion: number): Promise<number | null> {
    const rows = this.unwrap(
      await this.db
        .from("stepstack_state")
        .update({ data, version: baseVersion + 1, updated_at: new Date().toISOString() })
        .eq("user_id", userId)
        .eq("version", baseVersion)
        .select("version"),
    ) as { version: number }[];
    return rows[0]?.version ?? null;
  }

  /** Removes everything this person synced. Their browsers keep their own copies. */
  async deleteAll(userId: string): Promise<void> {
    this.unwrapMaybe(await this.db.from("stepstack_roadmaps").delete().eq("user_id", userId));
    this.unwrapMaybe(await this.db.from("stepstack_state").delete().eq("user_id", userId));
  }

  /** How many people have synced at least once. For the admin tab. */
  async countSyncing(): Promise<number> {
    const res = await this.db.from("stepstack_state").select("user_id", { count: "exact", head: true });
    if (res.error) throw new Error(`[db] ${res.error.message}`);
    return res.count ?? 0;
  }
}
