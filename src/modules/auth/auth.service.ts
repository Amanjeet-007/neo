import "server-only";
import { auth, currentUser } from "@clerk/nextjs/server";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import { getServerEnv } from "@/config/env";
import { AppError } from "@/lib/action-result";
import type { Viewer } from "./auth.types";

/**
 * Wraps Clerk so the rest of the app never imports Clerk directly
 * for identity — swap auth providers here only.
 */
export class AuthService {
  /** Deduped per request: header and page share one Clerk API call. */
  getViewer = cache(async (): Promise<Viewer | null> => {
    const user = await currentUser();
    if (!user) return null;

    const emails = user.emailAddresses.map((e) => e.emailAddress.toLowerCase());
    const { adminEmails } = getServerEnv();
    const isAdmin =
      user.publicMetadata?.role === "admin" ||
      emails.some((e) => adminEmails.includes(e));

    const name =
      [user.firstName, user.lastName].filter(Boolean).join(" ") ||
      user.username ||
      // never expose the full email publicly — only the local part
      (user.primaryEmailAddress?.emailAddress.split("@")[0] ?? "User");

    return { id: user.id, name, image: user.imageUrl ?? null, isAdmin };
  });

  /** For server actions — throws a user-safe error. */
  async requireUser(): Promise<Viewer> {
    const viewer = await this.getViewer();
    if (!viewer) throw new AppError("Please sign in first.", 401);
    return viewer;
  }

  /**
   * For frequent server actions that only need "who is this": reads the session token,
   * with no call to Clerk's API (unlike getViewer).
   */
  async requireUserId(): Promise<string> {
    const { userId } = await auth();
    if (!userId) throw new AppError("Please sign in first.", 401);
    return userId;
  }

  async requireAdmin(): Promise<Viewer> {
    const viewer = await this.requireUser();
    if (!viewer.isAdmin) throw new AppError("Admins only.", 403);
    return viewer;
  }

  /** For pages/layouts — redirects or 404s instead of throwing. */
  async guardAdminPage(): Promise<Viewer> {
    const viewer = await this.getViewer();
    if (!viewer) redirect("/sign-in?redirect_url=/admin");
    if (!viewer.isAdmin) notFound();
    return viewer;
  }
}

export const authService = new AuthService();
