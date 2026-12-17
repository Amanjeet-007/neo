import { BaseRepository } from "@/modules/core/base.repository";
import type { AppUser } from "@/modules/users/users.types";
import type { ConnectCode, StepstackAccount, StepstackToken } from "./stepstack.types";

/** Talks to the stepstack_* tables (supabase/migrations/0007_stepstack.sql). No checks here: see the service. */
export class StepstackRepository extends BaseRepository {
  // ── Connect codes ───────────────────────────────────────────

  async createCode(row: Omit<ConnectCode, "created_at" | "used_at">): Promise<void> {
    this.unwrapMaybe(await this.db.from("stepstack_connect_codes").insert(row));
  }

  /**
   * Marks the code used and returns it, in one step: of two requests with the same code only one
   * gets it back. Expired and used codes are never returned.
   */
  async takeCode(codeHash: string): Promise<ConnectCode | null> {
    const rows = this.unwrap(
      await this.db
        .from("stepstack_connect_codes")
        .update({ used_at: new Date().toISOString() })
        .eq("code_hash", codeHash)
        .is("used_at", null)
        .gt("expires_at", new Date().toISOString())
        .select("*"),
    ) as ConnectCode[];
    return rows[0] ?? null;
  }

  /** Old codes are useless; clear them out now and then. */
  async deleteOldCodes(): Promise<void> {
    const dayAgo = new Date(Date.now() - 24 * 3600_000).toISOString();
    this.unwrapMaybe(await this.db.from("stepstack_connect_codes").delete().lt("expires_at", dayAgo));
  }

  // ── Tokens ──────────────────────────────────────────────────

  async createToken(row: Pick<StepstackToken, "user_id" | "token_hash" | "label">): Promise<void> {
    this.unwrapMaybe(await this.db.from("stepstack_tokens").insert(row));
  }

  async activeToken(tokenHash: string): Promise<StepstackToken | null> {
    return this.unwrapMaybe(
      await this.db
        .from("stepstack_tokens")
        .select("*")
        .eq("token_hash", tokenHash)
        .is("revoked_at", null)
        .maybeSingle<StepstackToken>(),
    );
  }

  async touchToken(id: string): Promise<void> {
    this.unwrapMaybe(await this.db.from("stepstack_tokens").update({ last_used_at: new Date().toISOString() }).eq("id", id));
  }

  async revokeToken(id: string): Promise<void> {
    this.unwrapMaybe(await this.db.from("stepstack_tokens").update({ revoked_at: new Date().toISOString() }).eq("id", id));
  }

  /** Signs every browser of this person out of StepStack. */
  async revokeAllTokens(userId: string): Promise<void> {
    this.unwrapMaybe(
      await this.db
        .from("stepstack_tokens")
        .update({ revoked_at: new Date().toISOString() })
        .eq("user_id", userId)
        .is("revoked_at", null),
    );
  }

  /** How many browsers this person has connected (tokens not revoked). */
  async deviceCount(userId: string): Promise<number> {
    const res = await this.db
      .from("stepstack_tokens")
      .select("id", { count: "exact", head: true })
      .eq("user_id", userId)
      .is("revoked_at", null);
    if (res.error) throw new Error(`[db] ${res.error.message}`);
    return res.count ?? 0;
  }

  /** How many browsers each person has connected (tokens not revoked). */
  async deviceCounts(): Promise<Map<string, number>> {
    const rows = this.unwrap(await this.db.from("stepstack_tokens").select("user_id").is("revoked_at", null)) as Pick<
      StepstackToken,
      "user_id"
    >[];
    const out = new Map<string, number>();
    for (const r of rows) out.set(r.user_id, (out.get(r.user_id) ?? 0) + 1);
    return out;
  }

  // ── Accounts ────────────────────────────────────────────────

  async account(userId: string): Promise<StepstackAccount | null> {
    return this.unwrapMaybe(
      await this.db.from("stepstack_accounts").select("*").eq("user_id", userId).maybeSingle<StepstackAccount>(),
    );
  }

  /** Creates the account on the first connect. An existing one is left as it is. */
  async ensureAccount(userId: string): Promise<void> {
    this.unwrapMaybe(
      await this.db.from("stepstack_accounts").upsert({ user_id: userId }, { onConflict: "user_id", ignoreDuplicates: true }),
    );
  }

  async updateAccount(
    userId: string,
    patch: Partial<Pick<StepstackAccount, "last_seen_at" | "extension_version" | "bonus_until" | "stats">>,
  ): Promise<void> {
    this.unwrapMaybe(await this.db.from("stepstack_accounts").update(patch).eq("user_id", userId));
  }

  /** Starts the Neo Lifetime bonus once: only when it has not started yet. */
  async startBonus(userId: string, until: string): Promise<void> {
    this.unwrapMaybe(
      await this.db.from("stepstack_accounts").update({ bonus_until: until }).eq("user_id", userId).is("bonus_until", null),
    );
  }

  /** How many launch-offer spots are taken. */
  async countLaunchClaims(): Promise<number> {
    const res = await this.db
      .from("stepstack_accounts")
      .select("user_id", { count: "exact", head: true })
      .not("launch_until", "is", null);
    if (res.error) throw new Error(`[db] ${res.error.message}`);
    return res.count ?? 0;
  }

  /**
   * Gives this person a launch-offer spot if one is left (never past `limit`, even under a rush: the
   * database function counts and writes in one locked step). True = they have it, false = spots are gone.
   */
  async claimLaunchOffer(userId: string, limit: number, until: string): Promise<boolean> {
    const res = await this.db.rpc("claim_stepstack_launch_offer", { p_user: userId, p_limit: limit, p_until: until });
    if (res.error) throw new Error(`[db] ${res.error.message}`);
    return res.data === true;
  }

  /** Gives this person an invite code if they have none (a code another request set first is kept). */
  async setReferralCode(userId: string, code: string): Promise<void> {
    const res = await this.db.from("stepstack_accounts").update({ referral_code: code }).eq("user_id", userId).is("referral_code", null);
    // 23505 = this code is taken by someone else: the caller tries another one.
    if (res.error) throw Object.assign(new Error(`[db] ${res.error.message}`), { code: res.error.code });
  }

  /** Redeems an invite code for a first-time connector. See migration 0012 for the answers. */
  async redeemReferral(userId: string, code: string, days: number, cap: number): Promise<string> {
    const res = await this.db.rpc("redeem_stepstack_referral", { p_user: userId, p_code: code, p_days: days, p_cap: cap });
    if (res.error) throw new Error(`[db] ${res.error.message}`);
    return String(res.data);
  }

  async listAccounts(limit: number): Promise<StepstackAccount[]> {
    return this.unwrap(
      await this.db.from("stepstack_accounts").select("*").order("last_seen_at", { ascending: false }).limit(limit),
    );
  }

  async countAccounts(since?: string): Promise<number> {
    let q = this.db.from("stepstack_accounts").select("user_id", { count: "exact", head: true });
    if (since) q = q.gte("last_seen_at", since);
    const res = await q;
    if (res.error) throw new Error(`[db] ${res.error.message}`);
    return res.count ?? 0;
  }

  // ── People (app_users, filled by the Users tab) ─────────────

  async person(userId: string): Promise<Pick<AppUser, "name" | "email" | "image" | "is_admin"> | null> {
    return this.unwrapMaybe(
      await this.db
        .from("app_users")
        .select("name, email, image, is_admin")
        .eq("id", userId)
        .maybeSingle<Pick<AppUser, "name" | "email" | "image" | "is_admin">>(),
    );
  }
}
