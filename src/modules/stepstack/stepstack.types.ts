import type { PlanId } from "@/config/pricing";

export type StepstackAccount = {
  user_id: string;
  first_connected_at: string;
  last_seen_at: string;
  extension_version: string | null;
  bonus_until: string | null;
  /** When the free Premium from the launch offer ends. null = no offer. */
  launch_until: string | null;
  referral_code: string | null;
  referred_by: string | null;
  /** Free Premium earned through referrals (ISO). */
  referral_until: string | null;
  referral_count: number;
  stats: Record<string, number>;
};

export type StepstackToken = {
  id: string;
  user_id: string;
  token_hash: string;
  label: string | null;
  created_at: string;
  last_used_at: string | null;
  revoked_at: string | null;
};

export type ConnectCode = {
  code_hash: string;
  user_id: string;
  code_challenge: string;
  redirect_uri: string;
  created_at: string;
  expires_at: string;
  used_at: string | null;
};

/** Why someone has Premium in StepStack. */
export type EntitlementSource = "purchase" | "neo_bonus" | "launch_offer" | "referral" | "admin";

/** The "first 100 users get Premium free" offer, as the pages show it. */
export type LaunchOffer = {
  limit: number;
  claimed: number;
  left: number;
  /** Spots are still open. */
  open: boolean;
  /** How long the free Premium lasts. null = Lifetime. */
  days: number | null;
};

/**
 * What the extension stores and checks offline. The field names match what the extension already
 * reads (`plan`, `period_end`, `lifetime`), so its premium checks keep working.
 */
export type Entitlement = {
  plan: "pro" | "free";
  status: "active" | "none";
  /** When Premium ends (ISO). null with lifetime=true = never; null with plan=free = no Premium. */
  period_end: string | null;
  lifetime: boolean;
  source: EntitlementSource | null;
  /** The plan bought, when the source is a purchase. */
  plan_id: PlanId | null;
  /** When this answer was made (ISO). */
  checkedAt: string;
  /** Ask again within this many days; past that the extension should treat Premium as unknown. */
  recheckDays: number;
};

/** What /api/stepstack/config answers, to anyone. */
export type StepstackPublicConfig = {
  /** true = free users get the free limits; false = everything is free. */
  freemium: boolean;
  /** The "first N users get Premium free" offer. null = not available (hide it). */
  launchOffer: LaunchOffer | null;
  /** Where "Get Premium" in the extension opens. */
  premiumUrl: string;
  plans: { id: PlanId; name: string; price: number; listPrice: number | null; months: number | null }[];
};

/**
 * Who the token belongs to, for the extension's account screen. `id` lets the extension notice
 * that a different account logged in on a browser that already synced with another one.
 */
export type ConnectedUser = { id: string; name: string; email: string | null; image: string | null };

/** One synced roadmap. `updated_at` is the extension's clock in ms; `data` is the roadmap itself. */
export type SyncRoadmapRow = { id: string; data: Record<string, unknown>; updated_at: number; deleted: boolean };

/** The synced document with everything else (notes, tasks, cards, ...). */
export type SyncState = { data: Record<string, unknown>; version: number };

/** What GET /api/stepstack/sync answers. */
export type SyncSnapshot = { userId: string; roadmaps: SyncRoadmapRow[]; state: SyncState | null };

/** The connect page's request, after checking. */
export type ConnectRequest = { redirectUri: string; state: string; codeChallenge: string };

/** One row of the admin StepStack tab. */
export type AdminStepstackUser = {
  userId: string;
  name: string;
  email: string | null;
  /** null = bought Premium but has not connected the extension yet. */
  firstConnectedAt: string | null;
  lastSeenAt: string | null;
  extensionVersion: string | null;
  devices: number;
  entitlement: Pick<Entitlement, "plan" | "period_end" | "lifetime" | "source">;
  paidPaise: number;
  stats: Record<string, number>;
};

export type AdminStepstackPayment = {
  userId: string;
  name: string;
  email: string | null;
  plan: string;
  amountPaise: number;
  paidAt: string | null;
};

export type StepstackOverview = {
  freemium: boolean;
  connected: number;
  /** People who synced at least once. */
  syncing: number;
  activeWeek: number;
  premium: number;
  revenuePaise: number;
  users: AdminStepstackUser[];
  payments: AdminStepstackPayment[];
};

/** What Neo's pages need to show a signed-in person the right StepStack next step. */
export type StepstackViewerStatus = {
  premium: boolean;
  entitlement: Entitlement;
  /** Logged in to Neo in at least one browser. */
  connected: boolean;
  devices: number;
  /** The free limits are on (Premium features are locked for free users). */
  freemium: boolean;
  /** May use sync and the web dashboard. */
  dashboard: boolean;
};

/** What the extension shows for "Invite friends". */
export type ReferralInfo = {
  code: string;
  /** The link to send: /stepstack/r/<code>. */
  link: string;
  /** Friends who joined and were rewarded. */
  joined: number;
  /** Rewards stop after this many friends. */
  cap: number;
  /** Days each of you gets per friend. */
  days: number;
};
