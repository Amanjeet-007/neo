import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { z } from "zod";
import { getStepstackEnv, publicEnv } from "@/config/env";
import { AppError } from "@/lib/action-result";
import { getAdminClient } from "@/lib/supabase/admin";
import { BillingService, billingService } from "@/modules/billing/billing.service";
import type { PaidPurchase } from "@/modules/billing/billing.types";
import { getPlans } from "@/modules/billing/billing.pricing";
import { SettingsRepository } from "@/modules/theme/theme.repository";
import { UsersRepository } from "@/modules/users/users.repository";
import { buildDashboard, type DashboardResult } from "./stepstack.dashboard";
import {
  bestActive,
  decideEntitlement,
  LAUNCH_LIFETIME_UNTIL,
  LAUNCH_OFFER_DAYS,
  LAUNCH_OFFER_LIMIT,
  NEO_LIFETIME_BONUS_DAYS,
  REFERRAL_CAP,
  REFERRAL_DAYS,
} from "./stepstack.entitlement";
import { applyRoadmapChange, buildRoadmapView, roadmapChangeSchema, type RoadmapView } from "./stepstack.roadmap";
import { StepstackRepository } from "./stepstack.repository";
import { StepstackSyncRepository } from "./stepstack.sync.repository";
import type {
  AdminStepstackPayment,
  AdminStepstackUser,
  ConnectedUser,
  ConnectRequest,
  Entitlement,
  LaunchOffer,
  ReferralInfo,
  StepstackOverview,
  StepstackViewerStatus,
  StepstackPublicConfig,
  StepstackToken,
  SyncRoadmapRow,
  SyncSnapshot,
} from "./stepstack.types";

/** site_settings key: "1" = the extension's free limits are on. */
const FREEMIUM_KEY = "stepstack_freemium";

const CODE_TTL_MS = 5 * 60_000;
const TOKEN_PREFIX = "sst_";
const DAY_MS = 24 * 3600_000;
const ADMIN_LIST_LIMIT = 300;
const PAYMENTS_SHOWN = 25;

/** Invite codes: 8 letters and digits, without the ones that look alike (0/O, 1/I). */
const REFERRAL_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const REFERRAL_CODE = /^[A-Z0-9]{8}$/;
const newReferralCode = () => Array.from(randomBytes(8), (b) => REFERRAL_ALPHABET[b % REFERRAL_ALPHABET.length]).join("");

const sha256 = (text: string) => createHash("sha256").update(text).digest("hex");
const base64url = (buf: Buffer) => buf.toString("base64url");
/** What the PKCE S256 method sends as code_challenge for a verifier. */
const challengeOf = (verifier: string) => base64url(createHash("sha256").update(verifier).digest());

/** https://<32 letters a–p>.chromiumapp.org/<path>: where chrome.identity.launchWebAuthFlow listens. */
const REDIRECT = /^https:\/\/([a-p]{32})\.chromiumapp\.org\/[\w\-./]*$/;
const PKCE = /^[A-Za-z0-9\-._~]{43,128}$/;
const CHALLENGE = /^[A-Za-z0-9\-_]{43}$/;

const exchangeSchema = z.object({
  code: z.string().min(20).max(200),
  code_verifier: z.string().regex(PKCE),
  redirect_uri: z.string().max(300),
  label: z.string().trim().max(60).optional(),
});

const checkInSchema = z
  .object({
    version: z.string().trim().max(20).optional(),
    // Small counters the extension reports for the admin tab (roadmaps, steps done, focus minutes…).
    stats: z
      .record(z.string().regex(/^[a-zA-Z][a-zA-Z0-9_]{0,39}$/), z.number().finite().min(0).max(1e9))
      .refine((s) => Object.keys(s).length <= 30, "Too many stats.")
      .optional(),
  });

/** A change to one task, made on the web dashboard. */
const DUE = z.union([z.literal(""), z.string().regex(/^\d{4}-\d{2}-\d{2}$/)]);
const taskChangeSchema = z.discriminatedUnion("op", [
  z.object({ op: z.literal("add"), title: z.string().trim().min(1).max(140), due: DUE.default("") }),
  z.object({ op: z.literal("toggle"), id: z.string().min(1).max(100) }),
  z.object({ op: z.literal("edit"), id: z.string().min(1).max(100), title: z.string().trim().min(1).max(140), due: DUE }),
  z.object({ op: z.literal("remove"), id: z.string().min(1).max(100) }),
]);
export type TaskChange = z.input<typeof taskChangeSchema>;

/** Sizes the sync accepts: big enough for years of notes, small enough to keep a request under Vercel's 4.5 MB. */
const MAX_ROADMAP_CHARS = 500_000;
const MAX_STATE_CHARS = 3_000_000;
const jsonChars = (v: unknown) => JSON.stringify(v).length;

const pushSchema = z.object({
  roadmaps: z
    .array(
      z.object({
        id: z.string().min(1).max(100),
        data: z.record(z.string(), z.unknown()).refine((d) => jsonChars(d) <= MAX_ROADMAP_CHARS, "Roadmap too large."),
        updated_at: z.number().int().min(0).max(1e14),
        deleted: z.boolean(),
      }),
    )
    .max(500)
    .default([]),
  state: z
    .object({
      data: z.record(z.string(), z.unknown()).refine((d) => jsonChars(d) <= MAX_STATE_CHARS, "Too much data."),
      baseVersion: z.number().int().min(0),
    })
    .optional(),
});

export class StepstackService {
  constructor(
    private readonly repo: StepstackRepository,
    private readonly billing: BillingService,
    private readonly users: UsersRepository,
    private readonly settings: SettingsRepository,
    private readonly sync: StepstackSyncRepository,
  ) {}

  // ── Connecting the extension (OAuth-style code flow with PKCE) ────────────

  /** Checks what the extension sent to the connect page. Returns a message that is safe to show when it is wrong. */
  parseConnectRequest(params: Record<string, string | string[] | undefined>): ConnectRequest | { error: string } {
    const one = (k: string) => (typeof params[k] === "string" ? (params[k] as string) : "");
    const redirectUri = one("redirect_uri");
    const state = one("state");
    const codeChallenge = one("code_challenge");
    const method = one("code_challenge_method") || "S256";

    const match = REDIRECT.exec(redirectUri);
    if (!match) return { error: "This link did not come from the StepStack extension." };
    const { extensionIds } = getStepstackEnv();
    if (extensionIds.length === 0 && publicEnv.isProduction) {
      return { error: "Connecting StepStack is not open yet." };
    }
    if (extensionIds.length > 0 && !extensionIds.includes(match[1])) {
      return { error: "This copy of StepStack cannot connect to Neo. Install it from the Chrome Web Store." };
    }
    if (method !== "S256" || !CHALLENGE.test(codeChallenge)) return { error: "This connect link is broken. Try again from StepStack." };
    if (state.length < 8 || state.length > 200) return { error: "This connect link is broken. Try again from StepStack." };
    return { redirectUri, state, codeChallenge };
  }

  /** The person said yes: make a one-time code and the address that hands it to the extension. */
  async approve(userId: string, request: ConnectRequest): Promise<string> {
    const code = base64url(randomBytes(32));
    await this.repo.createCode({
      code_hash: sha256(code),
      user_id: userId,
      code_challenge: request.codeChallenge,
      redirect_uri: request.redirectUri,
      expires_at: new Date(Date.now() + CODE_TTL_MS).toISOString(),
    });
    await this.repo.ensureAccount(userId);
    await this.claimLaunchOffer(userId);
    const url = new URL(request.redirectUri);
    url.searchParams.set("code", code);
    url.searchParams.set("state", request.state);
    return url.toString();
  }

  /**
   * Launch offer: the first LAUNCH_OFFER_LIMIT people to log in with Neo get free Premium. Never blocks
   * connecting: if the spots are gone, or the migration is not run yet, the person just connects on the free plan.
   */
  private async claimLaunchOffer(userId: string): Promise<void> {
    try {
      const until = LAUNCH_OFFER_DAYS === null ? LAUNCH_LIFETIME_UNTIL : new Date(Date.now() + LAUNCH_OFFER_DAYS * DAY_MS).toISOString();
      await this.repo.claimLaunchOffer(userId, LAUNCH_OFFER_LIMIT, until);
    } catch (e) {
      console.error("[stepstack] could not claim the launch offer", e);
    }
  }

  /** How many free-Premium spots are left. Null when it cannot be read (migration 0011 not run): hide the offer. */
  async launchOffer(): Promise<LaunchOffer | null> {
    try {
      const claimed = Math.min(await this.repo.countLaunchClaims(), LAUNCH_OFFER_LIMIT);
      const left = LAUNCH_OFFER_LIMIT - claimed;
      return { limit: LAUNCH_OFFER_LIMIT, claimed, left, open: left > 0, days: LAUNCH_OFFER_DAYS };
    } catch (e) {
      console.error("[stepstack] could not read the launch offer", e);
      return null;
    }
  }

  // ── Referral ──────────────────────────────────────────────────────────────

  /** This person's invite code and link. The code is made the first time it is asked for. */
  async referralInfo(userId: string): Promise<ReferralInfo> {
    await this.repo.ensureAccount(userId);
    let account = await this.repo.account(userId);
    for (let attempt = 0; !account?.referral_code && attempt < 5; attempt++) {
      try {
        await this.repo.setReferralCode(userId, newReferralCode());
      } catch (e) {
        if ((e as { code?: string }).code !== "23505") throw e; // a code clash: try another one
      }
      account = await this.repo.account(userId);
    }
    const code = account?.referral_code;
    if (!code) throw new AppError("Could not make your invite link. Try again.", 500);
    return {
      code,
      link: new URL(`/stepstack/r/${code}`, publicEnv.siteUrl).toString(),
      joined: account?.referral_count ?? 0,
      cap: REFERRAL_CAP,
      days: REFERRAL_DAYS,
    };
  }

  /** Redeems an invite code for someone who has just connected for the first time. Never blocks connecting. */
  async redeemReferral(userId: string, rawCode: string | null | undefined): Promise<void> {
    const code = String(rawCode ?? "").trim().toUpperCase();
    if (!REFERRAL_CODE.test(code)) return;
    try {
      await this.repo.redeemReferral(userId, code, REFERRAL_DAYS, REFERRAL_CAP);
    } catch (e) {
      console.error("[stepstack] could not redeem the invite code", e);
    }
  }

  /** The person said no: tell the extension, the way OAuth does. */
  denyUrl(request: ConnectRequest): string {
    const url = new URL(request.redirectUri);
    url.searchParams.set("error", "access_denied");
    url.searchParams.set("state", request.state);
    return url.toString();
  }

  /** The extension trades the code (plus its PKCE verifier) for a long-lived token for this browser. */
  async exchange(input: unknown): Promise<{ token: string; user: ConnectedUser; entitlement: Entitlement }> {
    const parsed = exchangeSchema.safeParse(input);
    if (!parsed.success) throw new AppError("The connect request could not be read.", 400);
    const { code, code_verifier, redirect_uri, label } = parsed.data;

    const row = await this.repo.takeCode(sha256(code));
    // One message for every failure, so the answer does not tell which part was wrong.
    const invalid = new AppError("This connect code is not valid any more. Connect again from StepStack.", 400);
    if (!row || row.redirect_uri !== redirect_uri || row.code_challenge !== challengeOf(code_verifier)) throw invalid;

    const token = TOKEN_PREFIX + base64url(randomBytes(32));
    await this.repo.createToken({ user_id: row.user_id, token_hash: sha256(token), label: label || null });
    await this.repo.ensureAccount(row.user_id);
    this.repo.deleteOldCodes().catch((e) => console.error("[stepstack] could not clear old codes", e));

    const [user, entitlement] = await Promise.all([this.connectedUser(row.user_id), this.entitlementFor(row.user_id)]);
    return { token, user, entitlement };
  }

  // ── Calls from the extension with its token ───────────────────────────────

  /** The token row for a raw token, or null when it is unknown or revoked. */
  async authenticate(rawToken: string | null): Promise<StepstackToken | null> {
    if (!rawToken || !rawToken.startsWith(TOKEN_PREFIX) || rawToken.length > 100) return null;
    return this.repo.activeToken(sha256(rawToken));
  }

  /** The weekly check: records that the extension is in use and answers with the current entitlement. */
  async checkIn(token: StepstackToken, input: unknown): Promise<{ user: ConnectedUser; entitlement: Entitlement }> {
    const parsed = checkInSchema.safeParse(input ?? {});
    const report = parsed.success ? parsed.data : {};
    await this.repo.ensureAccount(token.user_id);
    await Promise.all([
      this.repo.touchToken(token.id),
      this.repo.updateAccount(token.user_id, {
        last_seen_at: new Date().toISOString(),
        ...(report.version ? { extension_version: report.version } : {}),
        ...(report.stats ? { stats: report.stats } : {}),
      }),
    ]);
    const [user, entitlement] = await Promise.all([this.connectedUser(token.user_id), this.entitlementFor(token.user_id)]);
    return { user, entitlement };
  }

  /** "Sign out" in the extension: this browser's token stops working. */
  revoke(token: StepstackToken): Promise<void> {
    return this.repo.revokeToken(token.id);
  }

  /** Signs every browser of this person out of StepStack (from their Neo profile). */
  disconnectAll(userId: string): Promise<void> {
    return this.repo.revokeAllTokens(userId);
  }

  /**
   * What this person gets in StepStack right now. Starts the Neo Lifetime bonus the first time it is
   * asked for after they own Neo Lifetime (and only if they have connected StepStack).
   */
  async entitlementFor(userId: string): Promise<Entitlement> {
    const now = new Date();
    const [purchase, person, account] = await Promise.all([
      this.billing.premiumStatus(userId, "stepstack"),
      this.repo.person(userId),
      this.repo.account(userId),
    ]);
    let bonusUntil = account?.bonus_until ?? null;
    if (account && !bonusUntil && (await this.billing.hasNeoLifetime(userId))) {
      await this.repo.startBonus(userId, new Date(now.getTime() + NEO_LIFETIME_BONUS_DAYS * DAY_MS).toISOString());
      // Read back what was stored: if two checks raced, the first one's date is the one that counts.
      bonusUntil = (await this.repo.account(userId))?.bonus_until ?? null;
    }
    return decideEntitlement({
      purchase: purchase ? { plan: purchase.plan, expiresAt: purchase.expiresAt } : null,
      isAdmin: person?.is_admin ?? false,
      bonusUntil,
      launchUntil: account?.launch_until ?? null,
      referralUntil: account?.referral_until ?? null,
      now,
    });
  }

  // ── Public settings the extension reads (no token needed) ─────────────────

  /**
   * Whether the free limits are on, and today's prices. The extension reads this about once a day, so the
   * limits can be switched on or off from Admin → StepStack without a Chrome Web Store update.
   */
  async publicConfig(): Promise<StepstackPublicConfig> {
    const [freemium, plans, launch] = await Promise.all([this.freemiumOn(), getPlans("stepstack"), this.launchOffer()]);
    return {
      freemium,
      launchOffer: launch,
      premiumUrl: new URL("/stepstack/premium", publicEnv.siteUrl).toString(),
      plans: plans.map((p) => ({ id: p.id, name: p.name, price: p.price, listPrice: p.listPrice, months: p.months })),
    };
  }

  /** Off until the admin turns it on: StepStack then stays fully free, as before. */
  async freemiumOn(): Promise<boolean> {
    return (await this.settings.get(FREEMIUM_KEY)) === "1";
  }

  async setFreemium(on: boolean): Promise<void> {
    await this.settings.set(FREEMIUM_KEY, on ? "1" : "0");
  }

  /** For the person's own profile: their StepStack Premium and how many browsers are connected. */
  async profileStatus(userId: string): Promise<{ entitlement: Entitlement; devices: number }> {
    const [entitlement, devices] = await Promise.all([this.entitlementFor(userId), this.repo.deviceCount(userId)]);
    return { entitlement, devices };
  }

  /**
   * Where this person stands with StepStack, so Neo's pages can show the right next step
   * (connect, get Premium, or open the dashboard).
   */
  async viewerStatus(userId: string): Promise<StepstackViewerStatus> {
    const [entitlement, devices, freemium] = await Promise.all([
      this.entitlementFor(userId),
      this.repo.deviceCount(userId),
      this.freemiumOn(),
    ]);
    const premium = entitlement.plan === "pro";
    return { premium, entitlement, connected: devices > 0, devices, freemium, dashboard: premium || !freemium };
  }

  private async connectedUser(userId: string): Promise<ConnectedUser> {
    const person = await this.repo.person(userId);
    return { id: userId, name: person?.name ?? "Neo user", email: person?.email ?? null, image: person?.image ?? null };
  }

  // ── Sync (roadmaps, notes, tasks, cards… across browsers) ──────────────────

  /** Sync is part of Premium while the free limits are on; when they are off it is free like everything else. */
  private async assertSyncAllowed(userId: string): Promise<void> {
    if (!(await this.freemiumOn())) return;
    if ((await this.entitlementFor(userId)).plan !== "pro") {
      throw new AppError("Sync across browsers is a StepStack Premium feature.", 403);
    }
  }

  /** Everything this person synced. The extension merges it with what the browser has. */
  async pull(token: StepstackToken): Promise<SyncSnapshot> {
    await this.assertSyncAllowed(token.user_id);
    const [roadmaps, state] = await Promise.all([this.sync.roadmaps(token.user_id), this.sync.state(token.user_id)]);
    this.repo
      .updateAccount(token.user_id, { last_seen_at: new Date().toISOString() })
      .catch((e) => console.error("[stepstack] could not note the visit", e));
    return { userId: token.user_id, roadmaps: roadmaps.map((r) => ({ ...r, updated_at: Number(r.updated_at) })), state };
  }

  /**
   * Saves what the extension merged. A roadmap is written only when it is newer than the stored one.
   * The rest is written only if nobody else wrote since the version the extension merged from;
   * otherwise 409, and the extension merges again.
   */
  async push(token: StepstackToken, input: unknown): Promise<{ version: number | null }> {
    await this.assertSyncAllowed(token.user_id);
    const parsed = pushSchema.safeParse(input);
    if (!parsed.success) throw new AppError("The sync data could not be read.", 400);
    const { roadmaps, state } = parsed.data;

    if (roadmaps.length > 0) {
      const stored = await this.sync.roadmapTimes(token.user_id, roadmaps.map((r) => r.id));
      const newer: SyncRoadmapRow[] = roadmaps
        .filter((r) => r.updated_at >= (stored.get(r.id) ?? -1))
        // A deleted roadmap only needs to be remembered as deleted.
        .map((r) => (r.deleted ? { ...r, data: {} } : r));
      await this.sync.upsertRoadmaps(token.user_id, newer);
    }

    if (!state) return { version: null };
    if (state.baseVersion === 0) {
      if (await this.sync.insertState(token.user_id, state.data)) return { version: 1 };
      throw new AppError("Another browser synced at the same time. Merging again.", 409);
    }
    const version = await this.sync.updateState(token.user_id, state.data, state.baseVersion);
    if (version === null) throw new AppError("Another browser synced at the same time. Merging again.", 409);
    return { version };
  }

  /**
   * The web dashboard: tasks, upcoming topics and the streak, read from what StepStack synced. Read-only.
   * Same rule as sync: part of Premium while the free limits are on.
   */
  async dashboard(userId: string): Promise<DashboardResult> {
    const [rows, state] = await Promise.all([this.sync.roadmaps(userId), this.sync.stateWithTime(userId)]);
    if (rows.length === 0 && !state) return { status: "empty" };
    if ((await this.freemiumOn()) && (await this.entitlementFor(userId)).plan !== "pro") return { status: "premium_needed" };
    return {
      status: "ok",
      data: buildDashboard(
        rows.map((r) => ({ ...r, updated_at: Number(r.updated_at) })),
        state?.data ?? null,
        state?.updated_at ?? null,
      ),
    };
  }

  /**
   * Changes one task from the web dashboard, in the same synced document the extension merges, so the
   * change reaches StepStack at its next sync. Uses the extension's rules: the newest `updatedAt` wins, and a
   * deleted task is remembered in `tasks_deleted`. Retries when a browser synced at the same moment.
   */
  async changeTask(userId: string, input: unknown): Promise<void> {
    const parsed = taskChangeSchema.safeParse(input);
    if (!parsed.success) throw new AppError("That task could not be saved. Check the title and date.", 400);
    const change = parsed.data;
    await this.assertSyncAllowed(userId);

    for (let attempt = 0; attempt < 3; attempt++) {
      const stored = await this.sync.state(userId);
      const data: Record<string, unknown> = { ...(stored?.data ?? {}) };
      const tasks = (Array.isArray(data.tasks) ? data.tasks : []).filter(
        (t): t is Record<string, unknown> => !!t && typeof t === "object",
      );
      const now = Date.now();

      if (change.op === "add") {
        const id = `task_${now}_${randomBytes(3).toString("hex").slice(0, 4)}`;
        tasks.unshift({ id, title: change.title.replace(/\s+/g, " "), due: change.due, done: false, createdAt: now, updatedAt: now });
      } else {
        const i = tasks.findIndex((t) => t.id === change.id);
        if (i < 0) throw new AppError("This task is no longer there. Refresh the dashboard.", 404);
        if (change.op === "remove") {
          tasks.splice(i, 1);
          const tomb = data.tasks_deleted && typeof data.tasks_deleted === "object" ? { ...(data.tasks_deleted as object) } : {};
          data.tasks_deleted = { ...tomb, [change.id]: now };
        } else if (change.op === "toggle") {
          const t: Record<string, unknown> = { ...tasks[i], updatedAt: now, done: tasks[i].done !== true };
          if (t.done) t.doneAt = now;
          else delete t.doneAt;
          tasks[i] = t;
        } else {
          tasks[i] = { ...tasks[i], title: change.title.replace(/\s+/g, " "), due: change.due, updatedAt: now };
        }
      }
      data.tasks = tasks;

      if (!stored) {
        if (await this.sync.insertState(userId, data)) return;
      } else if ((await this.sync.updateState(userId, data, stored.version)) !== null) {
        return;
      }
    }
    throw new AppError("StepStack was syncing at the same moment. Try again.", 409);
  }

  /** One roadmap with its notes, for the page where it can be read and edited. Same Premium rule as the dashboard. */
  async roadmapDetail(userId: string, id: string): Promise<{ status: "ok"; roadmap: RoadmapView } | { status: "premium_needed" } | { status: "missing" }> {
    const row = await this.sync.roadmap(userId, id);
    if (!row || row.deleted) return { status: "missing" };
    if ((await this.freemiumOn()) && (await this.entitlementFor(userId)).plan !== "pro") return { status: "premium_needed" };
    const state = await this.sync.state(userId);
    return { status: "ok", roadmap: buildRoadmapView({ ...row, updated_at: Number(row.updated_at) }, state?.data.inbox) };
  }

  /**
   * One change to a roadmap from the web page: a step's status, a subtopic tick or a step's notes. It is applied to
   * what is stored now and saved only if nobody (a browser's sync) changed the roadmap in between; it then reaches
   * StepStack at its next sync, because the roadmap's updatedAt moves forward.
   */
  async changeRoadmap(userId: string, id: string, input: unknown): Promise<void> {
    const parsed = roadmapChangeSchema.safeParse(input);
    if (!parsed.success) throw new AppError("That change could not be saved.", 400);
    await this.assertSyncAllowed(userId);

    for (let attempt = 0; attempt < 3; attempt++) {
      const row = await this.sync.roadmap(userId, id);
      if (!row || row.deleted) throw new AppError("This roadmap is no longer there. Refresh the page.", 404);
      const oldTime = Number(row.updated_at);
      const newTime = Math.max(Date.now(), oldTime + 1);
      const next = applyRoadmapChange(row.data, parsed.data, newTime, new Date());
      if (!next) throw new AppError("This step is no longer there. Refresh the page.", 404);
      if (jsonChars(next) > MAX_ROADMAP_CHARS) throw new AppError("This roadmap is too large to save.", 413);
      if (await this.sync.updateRoadmapIfUnchanged(userId, id, next, newTime, oldTime)) return;
    }
    throw new AppError("StepStack was syncing at the same moment. Try again.", 409);
  }

  /** "Delete synced data": everything on Neo goes; each browser keeps its own copy. */
  async deleteSynced(token: StepstackToken): Promise<void> {
    await this.sync.deleteAll(token.user_id);
  }

  // ── Admin ─────────────────────────────────────────────────────────────────

  /** Everyone who connected StepStack or bought StepStack Premium, for the admin StepStack tab. */
  async overview(): Promise<StepstackOverview> {
    const weekAgo = new Date(Date.now() - 7 * DAY_MS).toISOString();
    const [accounts, connected, activeWeek, paid, devices, freemium, syncing] = await Promise.all([
      this.repo.listAccounts(ADMIN_LIST_LIMIT),
      this.repo.countAccounts(),
      this.repo.countAccounts(weekAgo),
      this.billing.paidPurchases("stepstack"),
      this.repo.deviceCounts(),
      this.freemiumOn(),
      this.sync.countSyncing().catch(() => 0), // 0 until migration 0008 is run
    ]);

    const accountIds = new Set(accounts.map((a) => a.user_id));
    const buyersOnly = [...new Set(paid.map((p) => p.user_id))].filter((id) => !accountIds.has(id));
    const people = await this.users.byIds([...accountIds, ...buyersOnly]);
    const byId = new Map(people.map((p) => [p.id, p]));

    const paidBy = new Map<string, PaidPurchase[]>();
    for (const p of paid) paidBy.set(p.user_id, [...(paidBy.get(p.user_id) ?? []), p]);

    const now = new Date();
    const row = (userId: string, account: (typeof accounts)[number] | null): AdminStepstackUser => {
      const person = byId.get(userId);
      const theirs = paidBy.get(userId) ?? [];
      const e = decideEntitlement({
        purchase: bestActive(theirs, now.getTime()),
        isAdmin: person?.is_admin ?? false,
        bonusUntil: account?.bonus_until ?? null,
        launchUntil: account?.launch_until ?? null,
        referralUntil: account?.referral_until ?? null,
        now,
      });
      return {
        userId,
        name: person?.name ?? "Unknown",
        email: person?.email ?? null,
        firstConnectedAt: account?.first_connected_at ?? null,
        lastSeenAt: account?.last_seen_at ?? null,
        extensionVersion: account?.extension_version ?? null,
        devices: devices.get(userId) ?? 0,
        entitlement: { plan: e.plan, period_end: e.period_end, lifetime: e.lifetime, source: e.source },
        paidPaise: theirs.reduce((sum, p) => sum + p.amount_paise, 0),
        stats: account?.stats ?? {},
      };
    };

    const users = [...accounts.map((a) => row(a.user_id, a)), ...buyersOnly.map((id) => row(id, null))];
    const premium = [...paidBy.values()].filter((list) => bestActive(list, now.getTime()) !== null).length;

    const payments: AdminStepstackPayment[] = paid.slice(0, PAYMENTS_SHOWN).map((p) => {
      const person = byId.get(p.user_id);
      return {
        userId: p.user_id,
        name: person?.name ?? "Unknown",
        email: person?.email ?? null,
        plan: p.plan,
        amountPaise: p.amount_paise,
        paidAt: p.paid_at,
      };
    });

    return {
      freemium,
      connected,
      syncing,
      activeWeek,
      premium,
      revenuePaise: paid.reduce((sum, p) => sum + p.amount_paise, 0),
      users,
      payments,
    };
  }
}

export const stepstackService = () => {
  const db = getAdminClient();
  return new StepstackService(
    new StepstackRepository(db),
    billingService(),
    new UsersRepository(db),
    new SettingsRepository(db),
    new StepstackSyncRepository(db),
  );
};
