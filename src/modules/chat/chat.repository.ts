import { BaseRepository } from "@/modules/core/base.repository";
import type { ChatMessage } from "./chat.types";

const TABLE = "chat_messages";

export type NewChatMessage = Omit<ChatMessage, "id" | "created_at" | "is_pinned" | "edited_at">;

export class ChatRepository extends BaseRepository {
  /** Newest page, returned oldest → newest for rendering. */
  async list(opts: { before?: string; topicId?: string; limit: number }): Promise<ChatMessage[]> {
    let q = this.db
      .from(TABLE)
      .select("*")
      .order("created_at", { ascending: false })
      .limit(opts.limit);
    if (opts.before) q = q.lt("created_at", opts.before);
    if (opts.topicId) q = q.contains("mentions", [opts.topicId]);
    const rows: ChatMessage[] = this.unwrap(await q);
    return rows.reverse();
  }

  async listPinned(limit = 5): Promise<ChatMessage[]> {
    return this.unwrap(
      await this.db
        .from(TABLE)
        .select("*")
        .eq("is_pinned", true)
        .order("created_at", { ascending: false })
        .limit(limit),
    );
  }

  async findById(id: string): Promise<ChatMessage | null> {
    return this.unwrapMaybe(await this.db.from(TABLE).select("*").eq("id", id).maybeSingle());
  }

  async lastByUser(userId: string): Promise<ChatMessage | null> {
    return this.unwrapMaybe(
      await this.db
        .from(TABLE)
        .select("*")
        .eq("user_id", userId)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle(),
    );
  }

  async insert(row: NewChatMessage): Promise<ChatMessage> {
    return this.unwrap(await this.db.from(TABLE).insert(row).select("*").single());
  }

  async setPinned(id: string, is_pinned: boolean): Promise<ChatMessage> {
    return this.unwrap(
      await this.db.from(TABLE).update({ is_pinned }).eq("id", id).select("*").single(),
    );
  }

  async updateContent(id: string, content: string, mentions: string[]): Promise<ChatMessage> {
    return this.unwrap(
      await this.db
        .from(TABLE)
        .update({ content, mentions, edited_at: new Date().toISOString() })
        .eq("id", id)
        .select("*")
        .single(),
    );
  }

  async remove(id: string): Promise<void> {
    this.unwrap(await this.db.from(TABLE).delete().eq("id", id));
  }
}
