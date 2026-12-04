import "server-only";
import { AppError } from "@/lib/action-result";
import { getAdminClient } from "@/lib/supabase/admin";
import { getPublicClient } from "@/lib/supabase/public";
import type { Viewer } from "@/modules/auth/auth.types";
import { projectService, type ProjectService } from "@/modules/projects/project.service";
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
    private readonly projects: ProjectService,
  ) {}

  async feed(opts: { before?: string; projectId?: string; limit?: number } = {}) {
    return this.reader.list({ ...opts, limit: opts.limit ?? CHAT_PAGE_SIZE });
  }

  pinned(): Promise<ChatMessage[]> {
    return this.reader.listPinned();
  }

  async post(viewer: Viewer, input: { content: string; replyTo?: string | null }) {
    const content = input.content.replace(/\r\n/g, "\n").trim();
    if (!content) throw new AppError("Message is empty.");
    if (content.length > CHAT_MAX_LENGTH)
      throw new AppError(`Max ${CHAT_MAX_LENGTH} characters.`);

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
    const refs = await this.projects.refs();
    return refs.filter((r) => slugs.includes(r.slug)).map((r) => r.id);
  }
}

export const chatService = () =>
  new ChatService(
    new ChatRepository(getPublicClient()),
    new ChatRepository(getAdminClient()),
    projectService.public(),
  );
