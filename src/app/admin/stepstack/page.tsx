import type { Metadata } from "next";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/container";
import { formatRupees, planById } from "@/config/pricing";
import { feedbackService } from "@/modules/stepstack/stepstack.feedback";
import { UNINSTALL_REASONS } from "@/modules/stepstack/stepstack.feedback.types";
import { FreemiumSwitch } from "@/modules/stepstack/components/freemium-switch";
import { setStepstackFreemiumAction } from "@/modules/stepstack/stepstack.actions";
import { stepstackService } from "@/modules/stepstack/stepstack.service";
import type { AdminStepstackUser } from "@/modules/stepstack/stepstack.types";

export const metadata: Metadata = { title: "StepStack · Admin" };
export const dynamic = "force-dynamic";

const date = (iso: string | null) =>
  iso ? new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "—";

/** Usage numbers the extension reports, with readable names. Unknown keys are shown as they come. */
const STAT_NAMES: Record<string, string> = {
  roadmaps: "roadmaps",
  steps: "steps",
  stepsDone: "steps done",
  focusMinutes: "focus min",
  cards: "cards",
  notes: "notes",
};

function AccessBadge({ e }: { e: AdminStepstackUser["entitlement"] }) {
  if (e.plan !== "pro") return <Badge>Free</Badge>;
  if (e.source === "admin") return <Badge tone="accent">Admin</Badge>;
  const until = e.lifetime ? "lifetime" : `until ${date(e.period_end)}`;
  if (e.source === "neo_bonus") return <Badge tone="ok">Neo bonus · {until}</Badge>;
  if (e.source === "referral") return <Badge tone="ok">Referral · {until}</Badge>;
  if (e.source === "launch_offer") return <Badge tone="ok">Launch offer · {until}</Badge>;
  return <Badge tone="ok">Premium · {until}</Badge>;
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

export default async function AdminStepstackPage() {
  const o = await stepstackService()
    .overview()
    .catch((e: unknown) => {
      console.error("[admin/stepstack]", e);
      return null;
    });

  if (!o) {
    return (
      <EmptyState title="Could not load StepStack">
        Run <code className="font-mono">supabase/migrations/0007_stepstack.sql</code> in the Supabase SQL editor, then reload.
      </EmptyState>
    );
  }

  // Loaded on its own, so a missing table does not hide the rest of the page.
  const feedback = await feedbackService()
    .latest()
    .catch((e: unknown) => {
      console.error("[admin/stepstack feedback]", e);
      return null;
    });

  return (
    <>
      <div className="mt-2 mb-6">
        <h1 className="text-3xl font-semibold tracking-tight">StepStack</h1>
        <p className="mt-1 max-w-xl text-sm text-muted">
          People who connected the StepStack extension to their Neo account, and who bought StepStack Premium. The extension
          checks in about once a week, so “last seen” can be a few days old.
        </p>
      </div>

      <section
        aria-labelledby="freemium-heading"
        className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border bg-surface p-4"
      >
        <div className="max-w-xl">
          <h2 id="freemium-heading" className="text-sm font-semibold">
            Free limits: {o.freemium ? "on" : "off"}
          </h2>
          <p className="mt-0.5 text-xs text-muted">
            {o.freemium
              ? "Free users get the free plan; Premium features need Premium."
              : "Everything in StepStack is free for everyone. Turn this on to start selling Premium."}{" "}
            The extension picks up a change within a day.
          </p>
        </div>
        <FreemiumSwitch on={o.freemium} save={setStepstackFreemiumAction} />
      </section>

      <section aria-label="Totals" className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        <Stat label="Connected" value={o.connected} hint="Neo accounts" />
        <Stat label="Syncing" value={o.syncing} hint="synced at least once" />
        <Stat label="Active" value={o.activeWeek} hint="seen in the last 7 days" />
        <Stat label="Premium" value={o.premium} hint="paid plan running" />
        <Stat label="Revenue" value={formatRupees(o.revenuePaise / 100)} hint="StepStack orders" />
      </section>

      <h2 className="mt-10 mb-3 text-lg font-semibold tracking-tight">Recent payments</h2>
      {o.payments.length === 0 ? (
        <EmptyState title="No StepStack payments yet">Paid orders from /stepstack/premium show up here.</EmptyState>
      ) : (
        <ul className="divide-y divide-border overflow-hidden rounded-3xl border border-border bg-surface">
          {o.payments.map((p, i) => (
            <li key={`${p.userId}-${i}`} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 py-3 text-sm">
              <div className="min-w-0">
                <p className="truncate font-medium">{p.name}</p>
                <p className="truncate text-xs text-muted">{p.email ?? p.userId}</p>
              </div>
              <div className="text-right">
                <p className="font-medium tabular-nums">{formatRupees(p.amountPaise / 100)}</p>
                <p className="text-xs text-muted">
                  {planById(p.plan)?.name ?? p.plan} · {date(p.paidAt)}
                </p>
              </div>
            </li>
          ))}
        </ul>
      )}

      <h2 className="mt-10 mb-3 text-lg font-semibold tracking-tight">People</h2>
      {o.users.length === 0 ? (
        <EmptyState title="Nobody has connected yet">People appear here after they press “Login with Neo” in StepStack.</EmptyState>
      ) : (
        <ul className="divide-y divide-border overflow-hidden rounded-3xl border border-border bg-surface">
          {o.users.map((u) => {
            const stats = Object.entries(u.stats).slice(0, 6);
            return (
              <li key={u.userId} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
                <div className="min-w-0 flex-1 basis-48">
                  <p className="truncate text-sm font-medium">{u.name}</p>
                  <p className="truncate text-xs text-muted">{u.email ?? u.userId}</p>
                </div>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                  <AccessBadge e={u.entitlement} />
                  <span className="text-xs text-muted">
                    {u.firstConnectedAt ? (
                      <>
                        Connected {date(u.firstConnectedAt)} · last seen {date(u.lastSeenAt)}
                        {u.extensionVersion && <> · v{u.extensionVersion}</>}
                        {u.devices > 0 && <> · {u.devices} {u.devices === 1 ? "browser" : "browsers"}</>}
                      </>
                    ) : (
                      "Bought, not connected yet"
                    )}
                    {u.paidPaise > 0 && <> · paid {formatRupees(u.paidPaise / 100)}</>}
                  </span>
                </div>
                {stats.length > 0 && (
                  <p className="basis-full text-xs text-muted tabular-nums">
                    {stats.map(([k, v]) => `${v.toLocaleString("en-IN")} ${STAT_NAMES[k] ?? k}`).join(" · ")}
                  </p>
                )}
              </li>
            );
          })}
        </ul>
      )}

      <h2 className="mt-10 mb-3 text-lg font-semibold tracking-tight">Uninstall feedback</h2>
      {feedback === null ? (
        <EmptyState title="Could not load feedback">
          Run <code className="font-mono">supabase/migrations/0010_stepstack_feedback.sql</code> in the Supabase SQL editor,
          then reload.
        </EmptyState>
      ) : feedback.length === 0 ? (
        <EmptyState title="No feedback yet">Answers from /stepstack/uninstall show up here.</EmptyState>
      ) : (
        <ul className="divide-y divide-border overflow-hidden rounded-3xl border border-border bg-surface">
          {feedback.map((f) => (
            <li key={f.id} className="px-4 py-3 text-sm">
              <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
                <p className="font-medium">{UNINSTALL_REASONS[f.reason as keyof typeof UNINSTALL_REASONS] ?? f.reason}</p>
                <p className="text-xs text-muted">
                  {date(f.created_at)}
                  {f.extension_version && <> · v{f.extension_version}</>}
                </p>
              </div>
              {f.comment && <p className="mt-1 whitespace-pre-wrap break-words text-muted">{f.comment}</p>}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
