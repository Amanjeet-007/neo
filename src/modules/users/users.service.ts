import "server-only";
import { getAdminClient } from "@/lib/supabase/admin";
import type { IdentityRecord } from "@/modules/auth/auth.types";
import { billingService } from "@/modules/billing/billing.service";
import { UsersRepository } from "./users.repository";
import type { AdminPayment, AdminUserRow, AppUser, PaidByCurrency, UserPlan, UsersOverview } from "./users.types";

/** Adds `amount` into the right currency bucket, creating it if needed. Never mixes currencies. */
function addPaid(into: PaidByCurrency, currency: string, amount: number): PaidByCurrency {
  if (currency !== "INR" && currency !== "USD") return into; // only currencies we actually charge in
  return { ...into, [currency]: (into[currency] ?? 0) + amount };
}

/** The table shows the newest people; the counts above it always cover everyone. */
const LIST_LIMIT = 300;
const PAYMENTS_SHOWN = 25;

export class UsersService {
  constructor(private readonly repo: UsersRepository) {}

  /** Remembers a person who just used the site: name, email, admin flag, last seen. */
  async remember(person: IdentityRecord): Promise<void> {
    await this.repo.upsertMany([{ ...person, last_seen_at: new Date().toISOString() }]);
  }

  /** Copies everyone from Clerk into the database (people who signed up before this existed). */
  async backfill(people: IdentityRecord[]): Promise<number> {
    for (let i = 0; i < people.length; i += 500) await this.repo.upsertMany(people.slice(i, i + 500));
    return people.length;
  }

  async overview(): Promise<UsersOverview> {
    const [total, admins, list, paid] = await Promise.all([
      this.repo.count(),
      this.repo.count(true),
      this.repo.list(LIST_LIMIT),
      // Neo purchases only. StepStack has its own admin tab.
      billingService().paidPurchases("neo"),
    ]);

    // Someone may have paid without ever being copied here: add them so no payment is hidden.
    const known = new Set(list.map((u) => u.id));
    const missing = [...new Set(paid.map((p) => p.user_id))].filter((id) => !known.has(id));
    const extra = await this.repo.byIds(missing);
    const everyone: AppUser[] = [...list, ...extra];
    const byId = new Map(everyone.map((u) => [u.id, u]));

    const now = Date.now();
    const active = (p: (typeof paid)[number]) => p.expires_at === null || new Date(p.expires_at).getTime() > now;

    const perUser = new Map<string, { plan: UserPlan; paid: PaidByCurrency }>();
    for (const p of paid) {
      const current = perUser.get(p.user_id) ?? { plan: { kind: "free" } as UserPlan, paid: {} as PaidByCurrency };
      current.paid = addPaid(current.paid, p.currency, p.amount_paise);
      const next: UserPlan = !active(p)
        ? { kind: "expired", until: p.expires_at! }
        : p.expires_at === null
          ? { kind: "lifetime" }
          : { kind: "year", until: p.expires_at };
      current.plan = better(current.plan, next);
      perUser.set(p.user_id, current);
    }

    const users: AdminUserRow[] = everyone.map((u) => {
      const entry = perUser.get(u.id);
      const plan: UserPlan = u.is_admin ? { kind: "admin" } : (entry?.plan ?? { kind: "free" });
      return { ...u, plan, paid: entry?.paid ?? {} };
    });

    const premiumUsers = [...perUser.entries()].filter(([id, v]) => !byId.get(id)?.is_admin && isPremium(v.plan)).length;
    const expiredUsers = [...perUser.entries()].filter(([id, v]) => !byId.get(id)?.is_admin && v.plan.kind === "expired").length;

    const payments: AdminPayment[] = paid.slice(0, PAYMENTS_SHOWN).map((p) => {
      const u = byId.get(p.user_id);
      return {
        userId: p.user_id,
        name: u?.name ?? "Unknown",
        email: u?.email ?? null,
        plan: p.plan,
        amountPaise: p.amount_paise,
        currency: p.currency,
        paidAt: p.paid_at,
      };
    });

    return {
      totalUsers: Math.max(total, everyone.length),
      admins,
      premiumUsers,
      expiredUsers,
      freeUsers: Math.max(0, Math.max(total, everyone.length) - admins - premiumUsers - expiredUsers),
      revenue: paid.reduce((sum, p) => addPaid(sum, p.currency, p.amount_paise), {} as PaidByCurrency),
      users,
      payments,
      shown: list.length,
    };
  }
}

const isPremium = (plan: UserPlan) => plan.kind === "lifetime" || plan.kind === "year";

/** Lifetime beats a year that is still running, which beats an expired one, which beats free. */
function better(a: UserPlan, b: UserPlan): UserPlan {
  const rank = (p: UserPlan) => (p.kind === "lifetime" ? 3 : p.kind === "year" ? 2 : p.kind === "expired" ? 1 : 0);
  if (rank(a) !== rank(b)) return rank(a) > rank(b) ? a : b;
  if (a.kind === "year" && b.kind === "year") return a.until >= b.until ? a : b;
  if (a.kind === "expired" && b.kind === "expired") return a.until >= b.until ? a : b;
  return a;
}

export const usersService = () => new UsersService(new UsersRepository(getAdminClient()));
