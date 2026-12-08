"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { ok, toResult, type ActionResult } from "@/lib/action-result";
import { authService } from "@/modules/auth/auth.service";
import { saveSiteTheme, THEME_TAG } from "./theme.service";

export async function setThemeAction(id: string): Promise<ActionResult<null>> {
  try {
    await authService.requireAdmin();
    await saveSiteTheme(id);
    revalidateTag(THEME_TAG, { expire: 0 });
    revalidatePath("/", "layout");
    return ok(null);
  } catch (e) {
    return toResult(e);
  }
}
