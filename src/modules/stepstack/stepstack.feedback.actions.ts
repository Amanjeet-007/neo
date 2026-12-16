"use server";

import { ok, toResult, type ActionResult } from "@/lib/action-result";
import { feedbackService } from "./stepstack.feedback";

/** Public on purpose: the person has just removed the extension and may have no account. */
export async function sendUninstallFeedbackAction(_previous: ActionResult | null, form: FormData): Promise<ActionResult> {
  try {
    // A hidden field people never see. Simple bots fill it in; pretend it worked.
    if (!form.get("website")) {
      await feedbackService().send(form.get("reason"), form.get("comment"), form.get("version"));
    }
    return ok(undefined);
  } catch (e) {
    return toResult(e);
  }
}
