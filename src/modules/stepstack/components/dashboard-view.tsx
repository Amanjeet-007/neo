"use client";

import { CalendarClock, CheckCircle2, Circle, CircleDot, Flame, ListTodo, Map as MapIcon, RefreshCw } from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo, useSyncExternalStore, useTransition } from "react";
import { Button } from "@/components/ui/button";
import type { DashboardData, DashboardStep, DashboardTask } from "../stepstack.dashboard";

/** One line of the Today / Upcoming lists: a task or a roadmap step with a date. */
type Item = { key: string; kind: "task" | "step"; title: string; due: string; days: number; context: string | null; inProgress: boolean };

const ymd = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

/** Whole days from today (in this browser's time zone) to a 'YYYY-MM-DD' date. */
function daysUntil(due: string, now: Date): number {
  const [y, m, d] = due.split("-").map(Number);
  const today = new Date(now);
  today.setHours(0, 0, 0, 0);
  return Math.round((new Date(y, m - 1, d).getTime() - today.getTime()) / 864e5);
}

function currentStreak(log: Record<string, number>, now: Date): number {
  const d = new Date(now);
  if (!(log[ymd(d)] > 0)) d.setDate(d.getDate() - 1);
  let n = 0;
  while (log[ymd(d)] > 0) {
    n++;
    d.setDate(d.getDate() - 1);
  }
  return n;
}

function dueLabel(days: number, due: string): { text: string; tone: string } {
  if (days < 0) return { text: `${-days}d overdue`, tone: "text-danger" };
  if (days === 0) return { text: "Today", tone: "text-accent" };
  if (days === 1) return { text: "Tomorrow", tone: "text-warn" };
  const dt = new Date(`${due}T00:00:00`);
  return {
    text: dt.toLocaleDateString(undefined, days < 7 ? { weekday: "short", day: "numeric", month: "short" } : { day: "numeric", month: "short" }),
    tone: "text-muted",
  };
}

const fromTask = (t: DashboardTask, now: Date): Item => ({
  key: `t:${t.id}`,
  kind: "task",
  title: t.title,
  due: t.due,
  days: t.due ? daysUntil(t.due, now) : Number.NaN,
  context: t.roadmap,
  inProgress: false,
});

const fromStep = (s: DashboardStep, i: number, now: Date): Item => ({
  key: `s:${i}:${s.roadmap}:${s.title}`,
  kind: "step",
  title: s.title,
  due: s.due,
  days: daysUntil(s.due, now),
  context: s.phase ? `${s.roadmap} · ${s.phase}` : s.roadmap,
  inProgress: s.status === "in_progress",
});

const noSubscribe = () => () => {};

const byDays = (a: Item, b: Item) => a.days - b.days || (a.kind === b.kind ? 0 : a.kind === "step" ? -1 : 1) || a.title.localeCompare(b.title);

export function DashboardView({ data }: { data: DashboardData }) {
  const router = useRouter();
  const [refreshing, startRefresh] = useTransition();
  // "Today" is only known in the browser (the person's time zone). The server renders without it, so both agree.
  const today = useSyncExternalStore(noSubscribe, () => ymd(new Date()), () => null);
  const now = useMemo(() => (today ? new Date() : null), [today]);

  const view = useMemo(() => {
    if (!now) return null;
    const dated = [
      ...data.tasks.filter((t) => !t.done && t.due).map((t) => fromTask(t, now)),
      ...data.dueSteps.map((s, i) => fromStep(s, i, now)),
    ].filter((x) => !Number.isNaN(x.days));
    return {
      overdue: dated.filter((x) => x.days < 0).sort(byDays),
      today: dated.filter((x) => x.days === 0).sort(byDays),
      upcoming: dated.filter((x) => x.days > 0).sort(byDays).slice(0, 30),
      undated: data.tasks.filter((t) => !t.done && !t.due).map((t) => fromTask(t, now)),
      doneToday: data.tasks.filter((t) => t.done && t.doneAt && ymd(new Date(t.doneAt)) === ymd(now)).length,
      streak: currentStreak(data.activity, now),
    };
  }, [data, now]);

  const steps = data.roadmaps.reduce((acc, r) => ({ done: acc.done + r.done, total: acc.total + r.total }), { done: 0, total: 0 });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-muted">
        <span>
          {data.syncedAt
            ? `Last synced from StepStack ${new Date(data.syncedAt).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })}`
            : "Synced from StepStack"}
          . Changes made in StepStack show here after its next sync.
        </span>
        <Button variant="secondary" size="sm" onClick={() => startRefresh(() => router.refresh())} disabled={refreshing}>
          <RefreshCw size={14} className={refreshing ? "animate-spin" : undefined} /> Refresh
        </Button>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat icon={<Flame size={16} />} label="Day streak" value={view ? String(view.streak) : "–"} />
        <Stat icon={<CalendarClock size={16} />} label="Due today" value={view ? String(view.today.length) : "–"} />
        <Stat
          icon={<ListTodo size={16} />}
          label="Overdue"
          value={view ? String(view.overdue.length) : "–"}
          tone={view && view.overdue.length > 0 ? "text-danger" : undefined}
        />
        <Stat icon={<CheckCircle2 size={16} />} label="Steps done" value={`${steps.done}/${steps.total}`} />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Today" icon={<CalendarClock size={18} />}>
          {!view ? (
            <Skeleton />
          ) : view.overdue.length + view.today.length === 0 ? (
            <Empty>
              Nothing due today{view.doneToday ? ` · ${view.doneToday} done already` : ""}. Add due dates to tasks or roadmap
              steps in StepStack to see them here.
            </Empty>
          ) : (
            <ItemList items={[...view.overdue, ...view.today]} />
          )}
        </Panel>

        <Panel title="Upcoming" icon={<ListTodo size={18} />}>
          {!view ? (
            <Skeleton />
          ) : view.upcoming.length + view.undated.length === 0 ? (
            <Empty>No upcoming tasks or topics with a date.</Empty>
          ) : (
            <>
              <ItemList items={view.upcoming} />
              {view.undated.length > 0 && (
                <>
                  <p className="mt-4 mb-2 font-mono text-[11px] uppercase tracking-wider text-muted">No date</p>
                  <ItemList items={view.undated} />
                </>
              )}
            </>
          )}
        </Panel>
      </div>

      <Panel title="Next topics" icon={<MapIcon size={18} />}>
        {data.roadmaps.length === 0 ? (
          <Empty>No roadmaps yet. Create one in StepStack and it shows up here after the next sync.</Empty>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {data.roadmaps.map((r) => {
              const pct = r.total ? Math.round((r.done / r.total) * 100) : 0;
              return (
                <div key={r.id} className="rounded-2xl border border-border bg-bg p-4">
                  <div className="flex items-baseline justify-between gap-3">
                    <p className="min-w-0 truncate font-medium" title={r.title}>
                      {r.title}
                    </p>
                    <span className="shrink-0 font-mono text-xs text-muted">
                      {r.done}/{r.total} · {pct}%
                    </span>
                  </div>
                  <div
                    className="mt-2 h-1.5 overflow-hidden rounded-full bg-surface-2"
                    role="progressbar"
                    aria-valuenow={pct}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-label={`${r.title} progress`}
                  >
                    <div className="h-full rounded-full bg-accent" style={{ width: `${pct}%` }} />
                  </div>
                  {r.next.length === 0 ? (
                    <p className="mt-3 text-sm text-ok">Every step is done.</p>
                  ) : (
                    <ul className="mt-3 space-y-2 text-sm">
                      {r.next.map((s, i) => (
                        <li key={i} className="flex items-start gap-2">
                          {s.status === "in_progress" ? (
                            <CircleDot size={15} className="mt-0.5 shrink-0 text-accent" aria-label="In progress" />
                          ) : (
                            <Circle size={15} className="mt-0.5 shrink-0 text-muted" aria-label="Not started" />
                          )}
                          <span className="min-w-0">
                            {s.title}
                            {s.phase && <span className="block text-xs text-muted">{s.phase}</span>}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </Panel>
    </div>
  );
}

function Stat({ icon, label, value, tone }: { icon: React.ReactNode; label: string; value: string; tone?: string }) {
  return (
    <div className="rounded-2xl border border-border bg-surface p-4">
      <p className="flex items-center gap-1.5 text-xs text-muted">
        {icon} {label}
      </p>
      <p className={`mt-1 text-2xl font-semibold tracking-tight ${tone ?? ""}`}>{value}</p>
    </div>
  );
}

function Panel({ title, icon, children }: { title: string; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="rounded-3xl border border-border bg-surface p-5 sm:p-6">
      <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold tracking-tight">
        <span className="text-accent">{icon}</span> {title}
      </h2>
      {children}
    </section>
  );
}

function ItemList({ items }: { items: Item[] }) {
  return (
    <ul className="divide-y divide-border">
      {items.map((x) => {
        const due = x.due ? dueLabel(x.days, x.due) : null;
        return (
          <li key={x.key} className="flex items-start gap-3 py-2.5 first:pt-0 last:pb-0">
            <span className="mt-0.5 shrink-0 rounded-full border border-border px-2 py-px font-mono text-[10px] uppercase tracking-wider text-muted">
              {x.kind === "task" ? "Task" : x.inProgress ? "Doing" : "Topic"}
            </span>
            <span className="min-w-0 flex-1 text-sm">
              {x.title}
              {x.context && <span className="block truncate text-xs text-muted">{x.context}</span>}
            </span>
            {due && <span className={`shrink-0 text-xs font-medium ${due.tone}`}>{due.text}</span>}
          </li>
        );
      })}
    </ul>
  );
}

function Empty({ children }: { children: React.ReactNode }) {
  return <p className="text-sm text-muted">{children}</p>;
}

function Skeleton() {
  return (
    <div className="space-y-2" aria-hidden>
      <div className="h-4 w-3/4 animate-pulse rounded bg-surface-2" />
      <div className="h-4 w-1/2 animate-pulse rounded bg-surface-2" />
    </div>
  );
}
