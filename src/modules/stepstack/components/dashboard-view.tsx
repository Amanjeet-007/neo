"use client";

import {
  CalendarClock,
  Check,
  CheckCircle2,
  ChevronDown,
  Circle,
  CircleDot,
  Flame,
  ListTodo,
  Map as MapIcon,
  Pencil,
  Plus,
  RefreshCw,
  Trash2,
  X,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useOptimistic, useState, useSyncExternalStore, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { changeStepstackTaskAction } from "../stepstack.actions";
import type { DashboardData, DashboardStep, DashboardTask } from "../stepstack.dashboard";
import type { TaskChange } from "../stepstack.service";

// ── Dates (always in this browser's time zone) ───────────────────────────────

const ymd = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

function daysUntil(due: string, today: string): number {
  const [y, m, d] = due.split("-").map(Number);
  const [ty, tm, td] = today.split("-").map(Number);
  return Math.round((new Date(y, m - 1, d).getTime() - new Date(ty, tm - 1, td).getTime()) / 864e5);
}

function currentStreak(log: Record<string, number>, today: string): number {
  const [y, m, d0] = today.split("-").map(Number);
  const d = new Date(y, m - 1, d0);
  if (!(log[ymd(d)] > 0)) d.setDate(d.getDate() - 1);
  let n = 0;
  while (log[ymd(d)] > 0) {
    n++;
    d.setDate(d.getDate() - 1);
  }
  return n;
}

function dueLabel(due: string, today: string): { text: string; tone: string } {
  const days = daysUntil(due, today);
  if (days < 0) return { text: days === -1 ? "Yesterday" : `${-days} days late`, tone: "text-danger" };
  if (days === 0) return { text: "Today", tone: "text-accent" };
  if (days === 1) return { text: "Tomorrow", tone: "text-warn" };
  const dt = new Date(`${due}T00:00:00`);
  return {
    text: dt.toLocaleDateString(undefined, days < 7 ? { weekday: "short", day: "numeric", month: "short" } : { day: "numeric", month: "short" }),
    tone: "text-muted",
  };
}

const noSubscribe = () => () => {};

// ── Optimistic task changes ──────────────────────────────────────────────────

function applyChange(tasks: DashboardTask[], c: TaskChange): DashboardTask[] {
  switch (c.op) {
    case "add":
      return [{ id: `pending_${tasks.length}`, title: c.title, due: c.due ?? "", done: false, doneAt: null, roadmap: null }, ...tasks];
    case "toggle":
      return tasks.map((t) => (t.id === c.id ? { ...t, done: !t.done, doneAt: t.done ? null : Date.now() } : t));
    case "edit":
      return tasks.map((t) => (t.id === c.id ? { ...t, title: c.title, due: c.due } : t));
    case "remove":
      return tasks.filter((t) => t.id !== c.id);
  }
}

export function DashboardView({ data }: { data: DashboardData }) {
  const router = useRouter();
  const [refreshing, startRefresh] = useTransition();
  const [, startChange] = useTransition();
  const [tasks, optimistic] = useOptimistic(data.tasks, applyChange);
  const [error, setError] = useState<string | null>(null);
  // "Today" is only known in the browser. The server renders without it, so both agree.
  const today = useSyncExternalStore(noSubscribe, () => ymd(new Date()), () => null);

  function change(c: TaskChange) {
    setError(null);
    startChange(async () => {
      optimistic(c);
      const res = await changeStepstackTaskAction(c);
      if (!res.ok) setError(res.error);
    });
  }

  const view = useMemo(() => {
    if (!today) return null;
    const open = tasks.filter((t) => !t.done);
    const dueTasks = open.filter((t) => t.due && daysUntil(t.due, today) <= 0);
    const dueSteps = data.dueSteps.filter((s) => daysUntil(s.due, today) <= 0);
    const byDue = (a: { due: string }, b: { due: string }) => (a.due || "9999").localeCompare(b.due || "9999");
    return {
      dueTasks: [...dueTasks].sort(byDue),
      dueSteps: [...dueSteps].sort(byDue),
      lateCount: [...dueTasks, ...dueSteps].filter((x) => daysUntil(x.due, today) < 0).length,
      open: [...open].sort(byDue),
      done: tasks.filter((t) => t.done).sort((a, b) => (b.doneAt ?? 0) - (a.doneAt ?? 0)),
      upcomingSteps: data.dueSteps.filter((s) => daysUntil(s.due, today) > 0).sort(byDue).slice(0, 8),
      streak: currentStreak(data.activity, today),
    };
  }, [tasks, data, today]);

  const steps = data.roadmaps.reduce((acc, r) => ({ done: acc.done + r.done, total: acc.total + r.total }), { done: 0, total: 0 });

  return (
    <div className="min-w-0 space-y-6">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat icon={<Flame size={16} />} label="Day streak" value={view ? String(view.streak) : "–"} />
        <Stat icon={<CalendarClock size={16} />} label="Due today" value={view ? String(view.dueTasks.length + view.dueSteps.length - view.lateCount) : "–"} />
        <Stat
          icon={<ListTodo size={16} />}
          label="Late"
          value={view ? String(view.lateCount) : "–"}
          tone={view && view.lateCount > 0 ? "text-danger" : undefined}
        />
        <Stat icon={<CheckCircle2 size={16} />} label="Topics done" value={`${steps.done}/${steps.total}`} />
      </div>

      {error && (
        <p role="alert" className="flex items-start justify-between gap-3 rounded-2xl border border-danger/40 bg-danger/10 px-4 py-3 text-sm">
          {error}
          <button onClick={() => setError(null)} aria-label="Dismiss" className="shrink-0 text-muted hover:text-fg">
            <X size={16} />
          </button>
        </p>
      )}

      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <Panel title="Today" icon={<CalendarClock size={18} />} hint="Tasks and roadmap topics due today or late.">
          {!view ? (
            <Skeleton />
          ) : view.dueTasks.length + view.dueSteps.length === 0 ? (
            <Empty>Nothing due today. Enjoy it, or pick a topic from your roadmaps below.</Empty>
          ) : (
            <ul className="divide-y divide-border">
              {view.dueTasks.map((t) => (
                <TaskRow key={t.id} task={t} today={today!} onChange={change} compact />
              ))}
              {view.dueSteps.map((s, i) => (
                <StepRow key={`${i}:${s.roadmap}:${s.title}`} step={s} today={today!} />
              ))}
            </ul>
          )}
        </Panel>

        <Panel title="My tasks" icon={<ListTodo size={18} />} hint="Add, tick, edit or delete. StepStack gets the change the next time it opens.">
          <AddTask onAdd={(title, due) => change({ op: "add", title, due })} />
          {!view ? (
            <Skeleton />
          ) : view.open.length === 0 ? (
            <Empty>No open tasks. Add one above.</Empty>
          ) : (
            <ul className="mt-3 divide-y divide-border">
              {view.open.map((t) => (
                <TaskRow key={t.id} task={t} today={today!} onChange={change} />
              ))}
            </ul>
          )}
          {view && view.done.length > 0 && <DoneList tasks={view.done} today={today!} onChange={change} />}
        </Panel>
      </div>

      <Panel title="Next topics" icon={<MapIcon size={18} />} hint="What comes next in each roadmap. Open a roadmap to tick steps and read or write notes.">
        {view && view.upcomingSteps.length > 0 && (
          <div className="mb-5">
            <p className="mb-2 font-mono text-[11px] uppercase tracking-wider text-muted">Coming up</p>
            <ul className="divide-y divide-border">
              {view.upcomingSteps.map((s, i) => (
                <StepRow key={`${i}:${s.roadmap}:${s.title}`} step={s} today={today!} />
              ))}
            </ul>
          </div>
        )}
        {data.roadmaps.length === 0 ? (
          <Empty>No roadmaps yet. Create one in StepStack and it shows up here after it syncs.</Empty>
        ) : (
          <div className="grid grid-cols-[minmax(0,1fr)] gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
            {data.roadmaps.map((r) => (
              <RoadmapCard key={r.id} roadmap={r} />
            ))}
          </div>
        )}
      </Panel>

      <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-muted">
        <span className="min-w-0">
          {data.syncedAt
            ? `Last updated ${new Date(data.syncedAt).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })}. `
            : ""}
          Changes made in StepStack show here after it syncs.
        </span>
        <Button variant="secondary" size="sm" onClick={() => startRefresh(() => router.refresh())} disabled={refreshing}>
          <RefreshCw size={14} className={refreshing ? "animate-spin" : undefined} /> Refresh
        </Button>
      </div>
    </div>
  );
}

// ── Pieces ───────────────────────────────────────────────────────────────────

function AddTask({ onAdd }: { onAdd: (title: string, due: string) => void }) {
  const [title, setTitle] = useState("");
  const [due, setDue] = useState("");
  return (
    <form
      className="flex flex-wrap gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        const t = title.trim();
        if (!t) return;
        onAdd(t, due);
        setTitle("");
        setDue("");
      }}
    >
      <input
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        maxLength={140}
        placeholder="Add a task…"
        aria-label="New task"
        className="h-10 min-w-0 flex-[1_1_12rem] rounded-full border border-border bg-bg px-4 text-sm outline-none focus:border-accent"
      />
      <input
        type="date"
        value={due}
        onChange={(e) => setDue(e.target.value)}
        aria-label="Due date (optional)"
        className="h-10 min-w-0 flex-[0_1_10rem] rounded-full border border-border bg-bg px-3 text-sm text-muted outline-none focus:border-accent"
      />
      <Button type="submit" disabled={!title.trim()} aria-label="Add task">
        <Plus size={16} /> Add
      </Button>
    </form>
  );
}

function TaskRow({
  task: t,
  today,
  onChange,
  compact = false,
}: {
  task: DashboardTask;
  today: string;
  onChange: (c: TaskChange) => void;
  compact?: boolean;
}) {
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState(t.title);
  const [due, setDue] = useState(t.due);
  const pending = t.id.startsWith("pending_");
  const label = t.due ? dueLabel(t.due, today) : null;

  if (editing) {
    return (
      <li className="py-2.5">
        <form
          className="flex flex-wrap gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (!title.trim()) return;
            onChange({ op: "edit", id: t.id, title: title.trim(), due });
            setEditing(false);
          }}
        >
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={140}
            aria-label="Task title"
            autoFocus
            className="h-9 min-w-0 flex-[1_1_10rem] rounded-full border border-accent bg-bg px-3 text-sm outline-none"
          />
          <input
            type="date"
            value={due}
            onChange={(e) => setDue(e.target.value)}
            aria-label="Due date"
            className="h-9 min-w-0 flex-[0_1_9rem] rounded-full border border-border bg-bg px-3 text-sm outline-none focus:border-accent"
          />
          <Button type="submit" size="sm">
            Save
          </Button>
          <Button type="button" size="sm" variant="ghost" onClick={() => setEditing(false)}>
            Cancel
          </Button>
        </form>
      </li>
    );
  }

  return (
    <li className={cn("group flex items-start gap-3 py-2.5", pending && "opacity-60")}>
      <button
        onClick={() => onChange({ op: "toggle", id: t.id })}
        disabled={pending}
        aria-label={t.done ? `Mark "${t.title}" as not done` : `Mark "${t.title}" as done`}
        className={cn(
          "mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full border transition",
          t.done ? "border-ok bg-ok text-bg" : "border-muted hover:border-accent",
        )}
      >
        {t.done && <Check size={12} strokeWidth={3} />}
      </button>
      <span className="min-w-0 flex-1 text-sm">
        <span className={cn("break-words", t.done && "text-muted line-through")}>{t.title}</span>
        {(t.roadmap || (label && !compact)) && (
          <span className="mt-0.5 flex flex-wrap gap-x-2 text-xs text-muted">
            {label && !compact && <span className={label.tone}>{label.text}</span>}
            {t.roadmap && <span className="truncate">{t.roadmap}</span>}
          </span>
        )}
      </span>
      {compact && label && <span className={cn("shrink-0 text-xs font-medium", label.tone)}>{label.text}</span>}
      {!compact && !pending && (
        <span className="flex shrink-0 gap-1">
          <IconButton label={`Edit "${t.title}"`} onClick={() => setEditing(true)}>
            <Pencil size={14} />
          </IconButton>
          <IconButton
            label={`Delete "${t.title}"`}
            onClick={() => {
              if (window.confirm(`Delete "${t.title}"?`)) onChange({ op: "remove", id: t.id });
            }}
          >
            <Trash2 size={14} />
          </IconButton>
        </span>
      )}
    </li>
  );
}

function DoneList({ tasks, today, onChange }: { tasks: DashboardTask[]; today: string; onChange: (c: TaskChange) => void }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="mt-4 border-t border-border pt-3">
      <button
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="flex items-center gap-1 text-xs font-medium text-muted hover:text-fg"
      >
        <ChevronDown size={14} className={cn("transition", open && "rotate-180")} /> Done ({tasks.length})
      </button>
      {open && (
        <ul className="mt-2 divide-y divide-border">
          {tasks.slice(0, 50).map((t) => (
            <TaskRow key={t.id} task={t} today={today} onChange={onChange} />
          ))}
        </ul>
      )}
    </div>
  );
}

function StepRow({ step: s, today }: { step: DashboardStep; today: string }) {
  const label = s.due ? dueLabel(s.due, today) : null;
  return (
    <li className="flex items-start gap-3 py-2.5">
      {s.status === "in_progress" ? (
        <CircleDot size={18} className="mt-px shrink-0 text-accent" aria-label="Topic in progress" />
      ) : (
        <Circle size={18} className="mt-px shrink-0 text-muted" aria-label="Topic" />
      )}
      <span className="min-w-0 flex-1 text-sm">
        <span className="break-words">{s.title}</span>
        <span className="block truncate text-xs text-muted">{s.phase ? `${s.roadmap} · ${s.phase}` : s.roadmap}</span>
      </span>
      {label && <span className={cn("shrink-0 text-xs font-medium", label.tone)}>{label.text}</span>}
    </li>
  );
}

function RoadmapCard({ roadmap: r }: { roadmap: DashboardData["roadmaps"][number] }) {
  const pct = r.total ? Math.round((r.done / r.total) * 100) : 0;
  return (
    <div className="min-w-0 rounded-2xl border border-border bg-bg p-4">
      <Link href={`/stepstack/roadmaps/${encodeURIComponent(r.id)}`} className="line-clamp-2 font-medium break-words hover:text-accent hover:underline">
        {r.title}
      </Link>
      <div className="mt-2 flex items-center gap-3">
        <div
          className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-2"
          role="progressbar"
          aria-valuenow={pct}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={`${r.title} progress`}
        >
          <div className="h-full rounded-full bg-accent" style={{ width: `${pct}%` }} />
        </div>
        <span className="shrink-0 font-mono text-xs text-muted">
          {r.done}/{r.total} · {pct}%
        </span>
      </div>
      {r.next.length === 0 ? (
        <p className="mt-3 text-sm text-ok">Every topic is done.</p>
      ) : (
        <>
          <p className="mt-4 mb-1 font-mono text-[11px] uppercase tracking-wider text-muted">Up next</p>
          <ul className="space-y-2 text-sm">
            {r.next.map((s, i) => (
              <li key={i} className="flex items-start gap-2">
                {s.status === "in_progress" ? (
                  <CircleDot size={15} className="mt-0.5 shrink-0 text-accent" aria-label="In progress" />
                ) : (
                  <Circle size={15} className="mt-0.5 shrink-0 text-muted" aria-label="Not started" />
                )}
                <span className="min-w-0 break-words">
                  {s.title}
                  {s.phase && <span className="block text-xs text-muted">{s.phase}</span>}
                </span>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

function IconButton({ label, onClick, children }: { label: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      aria-label={label}
      title={label}
      className="grid h-8 w-8 place-items-center rounded-full text-muted transition hover:bg-surface-2 hover:text-fg"
    >
      {children}
    </button>
  );
}

function Stat({ icon, label, value, tone }: { icon: React.ReactNode; label: string; value: string; tone?: string }) {
  return (
    <div className="min-w-0 rounded-2xl border border-border bg-surface p-4">
      <p className="flex items-center gap-1.5 text-xs text-muted">
        {icon} {label}
      </p>
      <p className={cn("mt-1 text-2xl font-semibold tracking-tight", tone)}>{value}</p>
    </div>
  );
}

function Panel({ title, icon, hint, children }: { title: string; icon: React.ReactNode; hint?: string; children: React.ReactNode }) {
  return (
    <section className="min-w-0 rounded-3xl border border-border bg-surface p-4 sm:p-6">
      <h2 className="flex items-center gap-2 text-lg font-semibold tracking-tight">
        <span className="text-accent">{icon}</span> {title}
      </h2>
      {hint && <p className="mt-1 mb-4 text-xs text-muted">{hint}</p>}
      {children}
    </section>
  );
}

function Empty({ children }: { children: React.ReactNode }) {
  return <p className="mt-3 text-sm text-muted">{children}</p>;
}

function Skeleton() {
  return (
    <div className="mt-3 space-y-2" aria-hidden>
      <div className="h-4 w-3/4 animate-pulse rounded bg-surface-2" />
      <div className="h-4 w-1/2 animate-pulse rounded bg-surface-2" />
    </div>
  );
}
