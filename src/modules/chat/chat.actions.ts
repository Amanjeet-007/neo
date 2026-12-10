"use server";

import { revalidateTag } from "next/cache";
import { ok, toResult, type ActionResult } from "@/lib/action-result";
import { authService } from "@/modules/auth/auth.service";
import { CHAT_TAG } from "./chat.preview";
import { chatService } from "./chat.service";
import type { ChatMessage } from "./chat.types";

export async function sendMessageAction(
  content: string,
  replyTo?: string | null,
): Promise<ActionResult<ChatMessage>> {
  try {
    const viewer = await authService.requireUser();
    const msg = await chatService().post(viewer, { content, replyTo });
    revalidateTag(CHAT_TAG, "max"); // previews catch up in the background
    return ok(msg);
  } catch (e) {
    return toResult(e);
  }
}

export async function editMessageAction(id: string, content: string): Promise<ActionResult<ChatMessage>> {
  try {
    const viewer = await authService.requireUser();
    const msg = await chatService().edit(viewer, id, content);
    revalidateTag(CHAT_TAG, { expire: 0 }); // previews must not keep showing the old text
    return ok(msg);
  } catch (e) {
    return toResult(e);
  }
}

export async function deleteMessageAction(id: string): Promise<ActionResult<null>> {
  try {
    const viewer = await authService.requireUser();
    await chatService().remove(viewer, id);
    revalidateTag(CHAT_TAG, { expire: 0 }); // a removed message must disappear at once
    return ok(null);
  } catch (e) {
    return toResult(e);
  }
}

export async function pinMessageAction(
  id: string,
  pinned: boolean,
): Promise<ActionResult<ChatMessage>> {
  try {
    const viewer = await authService.requireAdmin();
    return ok(await chatService().setPinned(viewer, id, pinned));
  } catch (e) {
    return toResult(e);
  }
}

export async function loadOlderAction(
  before: string,
  topicId?: string,
): Promise<ActionResult<ChatMessage[]>> {
  try {
    return ok(await chatService().feed({ before, topicId }));
  } catch (e) {
    return toResult(e);
  }
}
