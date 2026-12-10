import "server-only";
import { AppError } from "@/lib/action-result";
import { getAdminClient } from "@/lib/supabase/admin";
import { getPublicClient } from "@/lib/supabase/public";
import type { Viewer } from "@/modules/auth/auth.types";
import { chatTopics } from "./chat.directory";
import { ChatRepository } from "./chat.repository";
import {
  CHAT_COOLDOWN_MS,
  CHAT_MAX_LENGTH,
  CHAT_PAGE_SIZE,
  type ChatMessage,
} from "./chat.types";
import { extractMentionSlugs } from "./mention";

export class ChatService {
  constructor(
    private readonly reader: ChatRepository,
    private readonly writer: ChatRepository,
  ) {}

  async feed(opts: { before?: string; topicId?: string; limit?: number } = {}) {
    return this.reader.list({ ...opts, limit: opts.limit ?? CHAT_PAGE_SIZE });
  }

  pinned(): Promise<ChatMessage[]> {
    return this.reader.listPinned();
  }

  /** Trims the text and rejects empty or too long messages. */
  private clean(raw: string): string {
    const content = raw.replace(/\r\n/g, "\n").trim();
    if (!content) throw new AppError("Message is empty.");
    if (content.length > CHAT_MAX_LENGTH) throw new AppError(`Max ${CHAT_MAX_LENGTH} characters.`);
    return content;
  }

  async post(viewer: Viewer, input: { content: string; replyTo?: string | null }) {
    const content = this.clean(input.content);

    if (!viewer.isAdmin) {
      const last = await this.writer.lastByUser(viewer.id);
      if (last && Date.now() - new Date(last.created_at).getTime() < CHAT_COOLDOWN_MS) {
        throw new AppError("Slow down a little — wait a few seconds.");
      }
    }

    let replyTo: string | null = null;
    if (input.replyTo) {
      const parent = await this.writer.findById(input.replyTo);
      replyTo = parent?.id ?? null;
    }

    const mentions = await this.resolveMentions(content);

    return this.writer.insert({
      user_id: viewer.id,
      user_name: viewer.name,
      user_image: viewer.image,
      content,
      mentions,
      reply_to: replyTo,
    });
  }

  /** Only the author can change a message (not even an admin), so nobody is made to say something new. */
  async edit(viewer: Viewer, id: string, raw: string) {
    const content = this.clean(raw);
    const msg = await this.writer.findById(id);
    if (!msg) throw new AppError("This message no longer exists.", 404);
    if (msg.user_id !== viewer.id) throw new AppError("You can only edit your own messages.", 403);
    if (msg.content === content) return msg;
    return this.writer.updateContent(id, content, await this.resolveMentions(content));
  }

  async remove(viewer: Viewer, id: string) {
    const msg = await this.writer.findById(id);
    if (!msg) return;
    if (msg.user_id !== viewer.id && !viewer.isAdmin)
      throw new AppError("You can only delete your own messages.", 403);
    await this.writer.remove(id);
  }

  async setPinned(viewer: Viewer, id: string, pinned: boolean) {
    if (!viewer.isAdmin) throw new AppError("Admins only.", 403);
    return this.writer.setPinned(id, pinned);
  }

  private async resolveMentions(content: string): Promise<string[]> {
    const slugs = extractMentionSlugs(content);
    if (!slugs.length) return [];
    const topics = await chatTopics();
    return topics.filter((r) => slugs.includes(r.slug)).map((r) => r.id);
  }
}

export const chatService = () =>
  new ChatService(
    new ChatRepository(getPublicClient()),
    new ChatRepository(getAdminClient()),
  );
