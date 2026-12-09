import "server-only";
import type { Viewer } from "@/modules/auth/auth.types";

/**
 * Who may open a Premium lesson. Today: admins only.
 * When payments go live, add the purchase check here (and nowhere else), e.g.
 * `viewer.isAdmin || (await hasActivePremium(viewer.id))`.
 */
export function canOpenPremium(viewer: Viewer | null): boolean {
  return Boolean(viewer?.isAdmin);
}
