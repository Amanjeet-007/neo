"use server";

import { ok, toResult, type ActionResult } from "@/lib/action-result";
import { authService } from "@/modules/auth/auth.service";
import type { LearnProgress } from "./progress/progress-model";
import { learnProgressService } from "./progress/progress.service";

/** Sends this browser's progress, gets back the merged copy saved on the account. */
export async function syncLearnProgressAction(local: unknown): Promise<ActionResult<LearnProgress>> {
  try {
    const userId = await authService.requireUserId();
    return ok(await learnProgressService().sync(userId, local));
  } catch (e) {
    return toResult(e);
  }
}
