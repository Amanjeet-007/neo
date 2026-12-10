import "server-only";
import { auth, clerkClient, currentUser } from "@clerk/nextjs/server";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import { getServerEnv } from "@/config/env";
import { AppError } from "@/lib/action-result";
import type { IdentityRecord, Profile, Viewer } from "./auth.types";

/**
 * Wraps Clerk so the rest of the app never imports Clerk directly
 * for identity — swap auth providers here only.
 */
export class AuthService {
  /** One Clerk API call per request, shared by everything below. */
  private user = cache(() => currentUser());

  private isAdminUser(user: NonNullable<Awaited<ReturnType<typeof currentUser>>>): boolean {
    const emails = user.emailAddresses.map((e) => e.emailAddress.toLowerCase());
    const { adminEmails } = getServerEnv();
    return user.publicMetadata?.role === "admin" || emails.some((e) => adminEmails.includes(e));
  }

  private displayName(user: NonNullable<Awaited<ReturnType<typeof currentUser>>>): string {
    return (
      [user.firstName, user.lastName].filter(Boolean).join(" ") ||
      user.username ||
      // never expose the full email publicly — only the local part
      (user.primaryEmailAddress?.emailAddress.split("@")[0] ?? "User")
    );
  }

  private record(user: NonNullable<Awaited<ReturnType<typeof currentUser>>>): IdentityRecord {
    return {
      id: user.id,
      name: this.displayName(user),
      email: user.primaryEmailAddress?.emailAddress ?? user.emailAddresses[0]?.emailAddress ?? null,
      image: user.imageUrl ?? null,
      is_admin: this.isAdminUser(user),
      joined_at: new Date(user.createdAt).toISOString(),
    };
  }

  /** The signed-in person as a database record, or null. Shares the per-request Clerk call. */
  async currentIdentity(): Promise<IdentityRecord | null> {
    const user = await this.user();
    return user ? this.record(user) : null;
  }

  /** Everyone with an account, straight from Clerk. Admin only: used to fill the Users tab. */
  async allIdentities(): Promise<IdentityRecord[]> {
    await this.requireAdmin();
    const client = await clerkClient();
    const out: IdentityRecord[] = [];
    const pageSize = 100;
    for (let offset = 0; offset < 20_000; offset += pageSize) {
      const { data } = await client.users.getUserList({ limit: pageSize, offset, orderBy: "-created_at" });
      out.push(...data.map((u) => this.record(u)));
      if (data.length < pageSize) break;
    }
    return out;
  }

  /** Deduped per request: header and page share one Clerk API call. */
  getViewer = cache(async (): Promise<Viewer | null> => {
    const user = await this.user();
    if (!user) return null;
    return { id: user.id, name: this.displayName(user), image: user.imageUrl ?? null, isAdmin: this.isAdminUser(user) };
  });

  /**
   * The signed-in person's own details, for their profile page only.
   * Includes the full email, so never send this to anyone else.
   */
  getProfile = cache(async (): Promise<Profile | null> => {
    const user = await this.user();
    if (!user) return null;
    return {
      name: this.displayName(user),
      email: user.primaryEmailAddress?.emailAddress ?? null,
      image: user.imageUrl ?? null,
      joinedAt: new Date(user.createdAt).toISOString(),
      isAdmin: this.isAdminUser(user),
    };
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
