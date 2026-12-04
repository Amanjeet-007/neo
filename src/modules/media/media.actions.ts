"use server";

import { AppError, ok, toResult, type ActionResult } from "@/lib/action-result";
import { authService } from "@/modules/auth/auth.service";
import { mediaService } from "./media.service";

export async function uploadImageAction(
  formData: FormData,
): Promise<ActionResult<{ url: string }>> {
  try {
    await authService.requireAdmin();
    const file = formData.get("file");
    const folder = String(formData.get("folder") ?? "misc");
    if (!(file instanceof File) || file.size === 0) throw new AppError("No file selected.");
    const url = await mediaService.uploadImage(file, folder);
    return ok({ url });
  } catch (e) {
    return toResult(e);
  }
}
