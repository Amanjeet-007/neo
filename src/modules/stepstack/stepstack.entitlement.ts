import type { PlanId } from "@/config/pricing";
import type { PaidPurchase } from "@/modules/billing/billing.types";
import type { Entitlement } from "./stepstack.types";

/** Neo Lifetime includes this many days of StepStack Premium, from the first check-in after buying it. */
export const NEO_LIFETIME_BONUS_DAYS = 30;
/**
 * Launch offer: the first LAUNCH_OFFER_LIMIT people to log in with Neo get Premium free.
 * LAUNCH_OFFER_DAYS = how long it lasts; null = Lifetime. Lower it later (e.g. 365, then 180) to shorten the offer
 * for the people who come after. Spots already given keep what they got.
 */
export const LAUNCH_OFFER_LIMIT = 100;
export const LAUNCH_OFFER_DAYS: number | null = 365;
/** Stored as launch_until for a Lifetime spot (a date so far away it never ends). */
export const LAUNCH_LIFETIME_UNTIL = "9999-12-31T00:00:00.000Z";
const isLifetimeUntil = (iso: string) => new Date(iso).getUTCFullYear() >= 9000;
/** Referral: each friend who joins through your link gives you and them this many days, up to REFERRAL_CAP friends. */
export const REFERRAL_DAYS = 30;
export const REFERRAL_CAP = 12;
/** The extension works offline and asks again at least this often. */
export const RECHECK_DAYS = 7;

export type ActivePurchase = { plan: PlanId; expiresAt: string | null } | null;

/**
 * Who has StepStack Premium, and until when. Pure, so the admin tab and the extension get the same answer.
 * The longest access wins: lifetime first, then the latest end date.
 */
export function decideEntitlement(input: {
  purchase: ActivePurchase;
  isAdmin: boolean;
  bonusUntil: string | null;
  /** Free Premium from the launch offer, when this person got a spot. */
  launchUntil?: string | null;
  /** Free Premium earned through referrals. */
  referralUntil?: string | null;
  now: Date;
}): Entitlement {
  const base = { checkedAt: input.now.toISOString(), recheckDays: RECHECK_DAYS };
  type Option = Pick<Entitlement, "period_end" | "lifetime" | "source" | "plan_id">;
  const options: Option[] = [];
  if (input.purchase) {
    options.push({
      period_end: input.purchase.expiresAt,
      lifetime: input.purchase.expiresAt === null,
      source: "purchase",
      plan_id: input.purchase.plan,
    });
  }
  if (input.isAdmin) options.push({ period_end: null, lifetime: true, source: "admin", plan_id: null });
  if (input.bonusUntil && new Date(input.bonusUntil).getTime() > input.now.getTime()) {
    options.push({ period_end: input.bonusUntil, lifetime: false, source: "neo_bonus", plan_id: null });
  }
  if (input.launchUntil && new Date(input.launchUntil).getTime() > input.now.getTime()) {
    const forever = isLifetimeUntil(input.launchUntil);
    options.push({ period_end: forever ? null : input.launchUntil, lifetime: forever, source: "launch_offer", plan_id: null });
  }
  if (input.referralUntil && new Date(input.referralUntil).getTime() > input.now.getTime()) {
    options.push({ period_end: input.referralUntil, lifetime: false, source: "referral", plan_id: null });
  }
  if (options.length === 0) {
    return { ...base, plan: "free", status: "none", period_end: null, lifetime: false, source: null, plan_id: null };
  }
  const best = options.sort((a, b) => {
    if (a.lifetime !== b.lifetime) return a.lifetime ? -1 : 1;
    return (b.period_end ?? "").localeCompare(a.period_end ?? "");
  })[0];
  return { ...base, plan: "pro", status: "active", ...best };
}

/** The best purchase that is still running, from a list of paid purchases. */
export function bestActive(paid: Pick<PaidPurchase, "plan" | "expires_at">[], now: number): ActivePurchase {
  const running = paid.filter((p) => p.expires_at === null || new Date(p.expires_at).getTime() > now);
  if (running.length === 0) return null;
  const best = running.sort((a, b) => {
    if (a.expires_at === null) return -1;
    if (b.expires_at === null) return 1;
    return b.expires_at.localeCompare(a.expires_at);
  })[0];
  return { plan: best.plan, expiresAt: best.expires_at };
}
