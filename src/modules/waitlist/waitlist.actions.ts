"use server";

import { ok, toResult, type ActionResult } from "@/lib/action-result";
import { waitlistService } from "./waitlist.service";

/** Public on purpose: visitors do not need an account to ask for news. */
export async function joinWaitlistAction(_previous: ActionResult | null, form: FormData): Promise<ActionResult> {
  try {
    // A hidden field people never see. Simple bots fill it in; pretend it worked.
    if (!form.get("website")) await waitlistService().join(form.get("email"), form.get("source"));
    return ok(undefined);
  } catch (e) {
    return toResult(e);
  }
}
