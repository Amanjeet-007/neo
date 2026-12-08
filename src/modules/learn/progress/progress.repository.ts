import { BaseRepository } from "@/modules/core/base.repository";

const TABLE = "learn_progress";

export class LearnProgressRepository extends BaseRepository {
  /** The stored document, or null when the learner has none yet. Not validated here. */
  async get(userId: string): Promise<unknown | null> {
    const row = this.unwrapMaybe<{ data: unknown }>(
      await this.db.from(TABLE).select("data").eq("user_id", userId).maybeSingle(),
    );
    return row?.data ?? null;
  }

  async save(userId: string, data: unknown): Promise<void> {
    this.unwrap(await this.db.from(TABLE).upsert({ user_id: userId, data }, { onConflict: "user_id" }));
  }
}
