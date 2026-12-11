import type { Metadata } from "next";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/container";
import { formatMoney, planById } from "@/config/pricing";
import { SyncUsersButton } from "@/modules/users/components/sync-users-button";
import { syncUsersAction } from "@/modules/users/users.actions";
import { usersService } from "@/modules/users/users.service";
import type { PaidByCurrency, UserPlan } from "@/modules/users/users.types";

export const metadata: Metadata = { title: "Users · Admin" };
export const dynamic = "force-dynamic";

const date = (iso: string | null) =>
  iso ? new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "—";

/** "₹12,345" or, once both currencies have sales, "₹12,345 · $150". Never sums across currencies. */
function formatPaid(paid: PaidByCurrency): string {
  const parts = Object.entries(paid)
    .filter(([, amount]) => amount)
    .map(([currency, amount]) => formatMoney(amount! / 100, currency));
  return parts.length ? parts.join(" · ") : formatMoney(0, "INR");
}

function PlanBadge({ plan }: { plan: UserPlan }) {
  switch (plan.kind) {
    case "admin":
      return <Badge tone="accent">Admin</Badge>;
    case "lifetime":
      return <Badge tone="ok">Premium · lifetime</Badge>;
    case "year":
      return <Badge tone="ok">Premium · until {date(plan.until)}</Badge>;
    case "expired":
      return <Badge tone="warn">Expired {date(plan.until)}</Badge>;
    default:
      return <Badge>Free</Badge>;
  }
}

function Stat({ label, value, hint }: { label: string; value: string | number; hint?: string }) {
  return (
    <div className="rounded-2xl border border-border bg-surface p-4">
      <p className="label-mono">{label}</p>
      <p className="mt-1 text-2xl font-semibold tracking-tight tabular-nums">{value}</p>
      {hint && <p className="mt-0.5 text-xs text-muted">{hint}</p>}
    </div>
  );
}

export default async function AdminUsersPage() {
  const o = await usersService()
    .overview()
    .catch((e: unknown) => {
      console.error("[admin/users]", e);
      return null;
    });

  if (!o) {
    return (
      <EmptyState title="Could not load users">
        Run <code className="font-mono">supabase/migrations/0006_users_and_chat_edit.sql</code> in the Supabase SQL editor, then reload.
      </EmptyState>
    );
  }

  const paidShare = o.totalUsers ? Math.round((o.premiumUsers / o.totalUsers) * 100) : 0;

  return (
    <>
      <div className="mt-2 mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Users</h1>
          <p className="mt-1 max-w-xl text-sm text-muted">
            Everyone who signed in, and who bought Premium. New people appear here when they visit the site. Press Sync once to
            add people who signed up before.
          </p>
        </div>
        <SyncUsersButton sync={syncUsersAction} />
      </div>

      <section aria-label="Totals" className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        <Stat label="Users" value={o.totalUsers} hint={`${o.admins} ${o.admins === 1 ? "admin" : "admins"}`} />
        <Stat label="Paid" value={o.premiumUsers} hint={`${paidShare}% of users`} />
        <Stat label="Free" value={o.freeUsers} />
        <Stat label="Expired" value={o.expiredUsers} hint="had a year plan" />
        <Stat label="Revenue" value={formatPaid(o.revenue)} hint="all paid orders" />
      </section>

      <h2 className="mt-10 mb-3 text-lg font-semibold tracking-tight">Recent payments</h2>
      {o.payments.length === 0 ? (
        <EmptyState title="No payments yet">Paid orders show up here.</EmptyState>
      ) : (
        <ul className="divide-y divide-border overflow-hidden rounded-3xl border border-border bg-surface">
          {o.payments.map((p, i) => (
            <li key={`${p.userId}-${i}`} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 py-3 text-sm">
              <div className="min-w-0">
                <p className="truncate font-medium">{p.name}</p>
                <p className="truncate text-xs text-muted">{p.email ?? p.userId}</p>
              </div>
              <div className="text-right">
                <p className="font-medium tabular-nums">{formatMoney(p.amountPaise / 100, p.currency)}</p>
                <p className="text-xs text-muted">
                  {planById(p.plan)?.name ?? p.plan} · {date(p.paidAt)}
                </p>
              </div>
            </li>
          ))}
        </ul>
      )}

      <h2 className="mt-10 mb-3 text-lg font-semibold tracking-tight">All users</h2>
      {o.users.length === 0 ? (
        <EmptyState title="No users saved yet">Press “Sync from Clerk” to add everyone who has an account.</EmptyState>
      ) : (
        <>
          <ul className="divide-y divide-border overflow-hidden rounded-3xl border border-border bg-surface">
            {o.users.map((u) => (
              <li key={u.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
                {u.image ? (
                  <img src={u.image} alt="" width={36} height={36} className="h-9 w-9 shrink-0 rounded-full border border-border object-cover" />
                ) : (
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-surface-2 text-sm font-semibold">
                    {u.name.slice(0, 1).toUpperCase()}
                  </span>
                )}
                <div className="min-w-0 flex-1 basis-48">
                  <p className="truncate text-sm font-medium">{u.name}</p>
                  <p className="truncate text-xs text-muted">{u.email ?? "no email"}</p>
                </div>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                  <PlanBadge plan={u.plan} />
                  <span className="text-xs text-muted">
                    Joined {date(u.joined_at)}
                    {Object.keys(u.paid).length > 0 && <> · paid {formatPaid(u.paid)}</>}
                  </span>
                </div>
              </li>
            ))}
          </ul>
          {o.shown < o.totalUsers && (
            <p className="mt-3 text-xs text-muted">Showing the newest {o.shown} of {o.totalUsers} people.</p>
          )}
        </>
      )}
    </>
  );
}
