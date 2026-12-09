import "server-only";
import type { Viewer } from "@/modules/auth/auth.types";
import { billingService } from "@/modules/billing/billing.service";

/** Who may open a Premium lesson: admins, and anyone with a paid purchase that has not run out. */
export async function canOpenPremium(viewer: Viewer | null): Promise<boolean> {
  if (!viewer) return false;
  if (viewer.isAdmin) return true;
  try {
    return await billingService().hasPremium(viewer.id);
  } catch (e) {
    // If purchases cannot be read (for example the table is not created yet), stay locked
    // instead of crashing the page or letting anyone in.
    console.error("[premium] could not check purchases", e);
    return false;
  }
}
