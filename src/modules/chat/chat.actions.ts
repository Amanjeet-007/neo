"use server";

import { ok, toResult, type ActionResult } from "@/lib/action-result";
import { authService } from "@/modules/auth/auth.service";
import { chatService } from "./chat.service";
import type { ChatMessage } from "./chat.types";

export async function sendMessageAction(
  content: string,
  replyTo?: string | null,
): Promise<ActionResult<ChatMessage>> {
  try {
    const viewer = await authService.requireUser();
    const msg = await chatService().post(viewer, { content, replyTo });
    return ok(msg);
  } catch (e) {
    return toResult(e);
  }
}

export async function deleteMessageAction(id: string): Promise<ActionResult<null>> {
  try {
    const viewer = await authService.requireUser();
    await chatService().remove(viewer, id);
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
  projectId?: string,
): Promise<ActionResult<ChatMessage[]>> {
  try {
    return ok(await chatService().feed({ before, projectId }));
  } catch (e) {
    return toResult(e);
  }
}
