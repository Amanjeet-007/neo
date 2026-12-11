"use client";

import { Show, SignInButton } from "@clerk/nextjs";
import { ArrowRight, CloudCheck, CloudOff, Flame, Loader2 } from "lucide-react";
import Link from "next/link";
import { useMemo, useState, type ReactNode } from "react";
import { Button, ButtonLink } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/container";
import { cn } from "@/lib/utils";
import { VARIANTS, type Track } from "../learn.types";
import {
  addDays,
  dayKey,
  isLessonDone,
  lastLesson,
  preferredVariant,
  solvedTasks,
  streaks,
  type LearnProgress,
} from "../progress/progress-model";
import { useHydrated, useLearnProgress } from "../progress/progress-store";
import { useSyncStatus } from "../progress/progress-sync";

const WEEKS = 18;

export function LearnDashboard({ tracks }: { tracks: Track[] }) {
  const hydrated = useHydrated();
  const progress = useLearnProgress();

  if (!hydrated) {
    return <div className="h-96 animate-pulse rounded-3xl bg-surface-2" aria-busy="true" />;
  }

  const hasAnything =
    Object.keys(progress.activity).length > 0 ||
    Object.values(progress.lessons).some((l) => l.done) ||
    Object.keys(progress.prefs).length > 0;

  return (
    <div className="space-y-10">
      <SyncBanner />
      {hasAnything ? (
        <>
          <StatRow progress={progress} tracks={tracks} />
          <ActivityCalendar activity={progress.activity} />
          <PathList progress={progress} tracks={tracks} />
        </>
      ) : (
        <EmptyState title="Nothing here yet">
          <p>Finish a lesson, a quiz or a practice task and your progress shows up here.</p>
          <ButtonLink href="/learn/ml" className="mt-5">
            Start AI & Machine Learning <ArrowRight size={16} />
          </ButtonLink>
        </EmptyState>
      )}
    </div>
  );
}

function SyncBanner() {
  const status = useSyncStatus();
  return (
    <>
      <Show when="signed-out">
        <div className="flex flex-col gap-4 rounded-2xl border border-accent/40 bg-accent-soft/40 px-5 py-4 sm:flex-row sm:items-center">
          <div className="flex min-w-0 flex-1 items-start gap-3">
            <CloudOff size={20} className="mt-0.5 shrink-0 text-accent" />
            <p className="min-w-0 flex-1 text-sm">
              <span className="font-medium">You are learning as a guest.</span>{" "}
              <span className="text-muted">
                Progress is saved in this browser only. Sign in to keep it on every device; what you have done so far
                comes with you.
              </span>
            </p>
          </div>
          <SignInButton mode="modal">
            <Button size="sm" className="w-full shrink-0 sm:w-auto">
              Sign in to save progress
            </Button>
          </SignInButton>
        </div>
      </Show>
      <Show when="signed-in">
        <p className="flex items-center gap-2 text-sm text-muted" role="status">
          {status === "syncing" ? (
            <>
              <Loader2 size={15} className="animate-spin" /> Saving to your account…
            </>
          ) : status === "error" ? (
            <>
              <CloudOff size={15} className="text-warn" /> Could not reach the server. Your progress is safe in this
              browser and will be saved with your next change.
            </>
          ) : (
            <>
              <CloudCheck size={15} className="text-ok" /> Saved to your account
            </>
          )}
        </p>
      </Show>
    </>
  );
}

// ── Headline numbers ───────────────────────────────────────

function StatRow({ progress, tracks }: { progress: LearnProgress; tracks: Track[] }) {
  const streak = streaks(progress.activity);
  const readyLessons = tracks.flatMap((t) =>
    t.modules.flatMap((m) => m.lessons.filter((l) => l.ready).map((l) => ({ track: t.slug, lesson: l.slug }))),
  );
  const lessonsDone = readyLessons.filter((l) => isLessonDone(progress, l.track, l.lesson)).length;
  const tasks = solvedTasks(progress);
  const quizzes = Object.values(progress.quizzes);
  const quizScore = quizzes.length
    ? Math.round((quizzes.reduce((s, q) => s + q.correct, 0) / quizzes.reduce((s, q) => s + q.total, 0)) * 100)
    : null;

  return (
    <section aria-label="Your numbers" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <StatTile
        label="Current streak"
        value={`${streak.current} ${streak.current === 1 ? "day" : "days"}`}
        icon={<Flame size={16} className={streak.current > 0 ? "text-accent" : "text-muted"} />}
        note={
          streak.current > 0 && !streak.activeToday
            ? "Do one thing today to keep it going"
            : `Best: ${streak.best} ${streak.best === 1 ? "day" : "days"}`
        }
      />
      <StatTile label="Lessons completed" value={String(lessonsDone)} note={`of ${readyLessons.length} available`} />
      <StatTile
        label="Tasks solved"
        value={String(tasks.total)}
        note={`${tasks.easy} easy · ${tasks.medium} medium · ${tasks.hard} hard`}
      />
      <StatTile
        label="Quiz score"
        value={quizScore === null ? "–" : `${quizScore}%`}
        note={quizzes.length ? `best attempts, ${quizzes.length} ${quizzes.length === 1 ? "quiz" : "quizzes"}` : "no quizzes yet"}
      />
    </section>
  );
}

function StatTile({ label, value, note, icon }: { label: string; value: string; note: string; icon?: ReactNode }) {
  return (
    <div className="rounded-2xl border border-border bg-surface p-4 sm:p-5">
      <p className="flex items-center gap-1.5 text-sm text-muted">
        {icon}
        {label}
      </p>
      <p className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">{value}</p>
      <p className="mt-1 text-xs text-muted">{note}</p>
    </div>
  );
}

// ── Activity calendar ──────────────────────────────────────

const level = (count: number) => (count <= 0 ? 0 : count === 1 ? 1 : count <= 3 ? 2 : count <= 6 ? 3 : 4);
const CELL = ["bg-surface-2", "bg-(--heat-1)", "bg-(--heat-2)", "bg-(--heat-3)", "bg-(--heat-4)"];
const LEVEL_TEXT = ["none", "1", "2–3", "4–6", "7 or more"];

function formatDay(day: string) {
  const [y, m, d] = day.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" });
}

function ActivityCalendar({ activity }: { activity: Record<string, number> }) {
  const [hover, setHover] = useState<{ day: string; x: number; y: number } | null>(null);

  // Columns are weeks (Monday first), the last column is the current week.
  const { weeks, activeDays, total } = useMemo(() => {
    const today = dayKey();
    const [y, m, d] = today.split("-").map(Number);
    const mondayOffset = (new Date(y, m - 1, d).getDay() + 6) % 7;
    const start = addDays(today, -mondayOffset - (WEEKS - 1) * 7);
    const weeks: { day: string; future: boolean }[][] = [];
    let active = 0;
    let sum = 0;
    for (let w = 0; w < WEEKS; w++) {
      const week = [];
      for (let i = 0; i < 7; i++) {
        const day = addDays(start, w * 7 + i);
        const future = day > today;
        if (!future && (activity[day] ?? 0) > 0) {
          active++;
          sum += activity[day];
        }
        week.push({ day, future });
      }
      weeks.push(week);
    }
    return { weeks, activeDays: active, total: sum };
  }, [activity]);

  const listed = weeks
    .flat()
    .filter((c) => !c.future && (activity[c.day] ?? 0) > 0)
    .reverse();

  return (
    <section aria-labelledby="activity-heading" className="rounded-3xl border border-border bg-surface p-5 sm:p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="activity-heading" className="text-lg font-semibold tracking-tight">
          Activity
        </h2>
        <p className="text-sm text-muted">
          Active on {activeDays} {activeDays === 1 ? "day" : "days"} in the last {WEEKS} weeks · {total} things done
        </p>
      </div>

      <div className="relative mt-5 overflow-x-auto pb-1" onPointerLeave={() => setHover(null)}>
        <div
          className="grid w-max grid-flow-col grid-rows-7 gap-[2px]"
          role="img"
          aria-label={`Activity calendar for the last ${WEEKS} weeks: active on ${activeDays} days. A list view is below.`}
        >
          {weeks.flat().map(({ day, future }) => {
            const count = activity[day] ?? 0;
            return (
              <span
                key={day}
                onPointerEnter={(e) => {
                  if (future) return;
                  const box = e.currentTarget.getBoundingClientRect();
                  const parent = e.currentTarget.closest(".relative")!.getBoundingClientRect();
                  setHover({ day, x: box.left - parent.left + box.width / 2, y: box.top - parent.top });
                }}
                className={cn(
                  "block h-3 w-3 rounded-[3px] sm:h-3.5 sm:w-3.5",
                  future ? "bg-transparent" : CELL[level(count)],
                  hover?.day === day && "ring-2 ring-fg/60",
                )}
              />
            );
          })}
        </div>
        {hover && (
          <div
            className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs whitespace-nowrap shadow-sm"
            style={{ left: hover.x, top: hover.y - 6 }}
          >
            <span className="font-medium">{activity[hover.day] ?? 0}</span>{" "}
            <span className="text-muted">
              {(activity[hover.day] ?? 0) === 1 ? "thing" : "things"} done · {formatDay(hover.day)}
            </span>
          </div>
        )}
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-xs text-muted">
        <div className="flex items-center gap-1.5" aria-hidden>
          Less
          {CELL.map((c, i) => (
            <span key={i} className={cn("block h-3 w-3 rounded-[3px]", c)} title={LEVEL_TEXT[i]} />
          ))}
          More
        </div>
        <span>A lesson completed, a task checked or a quiz finished each count as one.</span>
      </div>

      <details className="mt-4 text-sm">
        <summary className="cursor-pointer text-muted hover:text-fg">Show as a list</summary>
        {listed.length === 0 ? (
          <p className="mt-2 text-muted">No activity in this period.</p>
        ) : (
          <table className="mt-3 w-full max-w-sm text-left">
            <thead>
              <tr className="text-xs text-muted">
                <th className="py-1 font-normal">Day</th>
                <th className="py-1 text-right font-normal">Things done</th>
              </tr>
            </thead>
            <tbody>
              {listed.map(({ day }) => (
                <tr key={day} className="border-t border-border">
                  <td className="py-1.5">{formatDay(day)}</td>
                  <td className="py-1.5 text-right tabular-nums">{activity[day]}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </details>
    </section>
  );
}

// ── Paths ──────────────────────────────────────────────────

function PathList({ progress, tracks }: { progress: LearnProgress; tracks: Track[] }) {
  const open = tracks.filter((t) => t.status === "available");
  return (
    <section aria-labelledby="paths-heading">
      <h2 id="paths-heading" className="mb-4 text-lg font-semibold tracking-tight">
        Your paths
      </h2>
      <ul className="space-y-3">
        {open.map((track) => {
          const ready = track.modules.flatMap((m) => m.lessons.filter((l) => l.ready));
          const done = ready.filter((l) => isLessonDone(progress, track.slug, l.slug)).length;
          const variant = preferredVariant(progress, track.slug) ?? track.variants[0];
          const last = lastLesson(progress, track.slug);
          const next = ready.find((l) => !isLessonDone(progress, track.slug, l.slug));
          const target = last && !isLessonDone(progress, track.slug, last) ? last : next?.slug ?? last;
          const targetTitle = ready.find((l) => l.slug === target)?.title;
          const pct = ready.length ? Math.round((done / ready.length) * 100) : 0;
          const tasks = solvedTasks(progress, track.slug);

          return (
            <li key={track.slug} className="rounded-3xl border border-border bg-surface p-5 sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-3">
                <div className="min-w-0">
                  <Link href={`/learn/${track.slug}`} className="text-lg font-semibold tracking-tight hover:text-accent">
                    {track.title}
                  </Link>
                  <p className="mt-0.5 text-sm text-muted">
                    Learning with {VARIANTS[variant].label} · {tasks.total} {tasks.total === 1 ? "task" : "tasks"} solved
                  </p>
                </div>
                {target && targetTitle && (
                  <ButtonLink href={`/learn/${track.slug}/${variant}/${target}`} size="sm" className="max-w-full">
                    <span className="min-w-0 truncate">
                      {done === 0 && !last ? "Start" : "Continue"}: {targetTitle}
                    </span>
                    <ArrowRight size={14} className="shrink-0" />
                  </ButtonLink>
                )}
              </div>
              <div className="mt-5">
                <div className="flex justify-between text-xs text-muted">
                  <span>
                    {done} of {ready.length} lessons
                  </span>
                  <span className="tabular-nums">{pct}%</span>
                </div>
                <div
                  className="mt-1.5 h-2 overflow-hidden rounded-full bg-accent-soft"
                  role="meter"
                  aria-valuemin={0}
                  aria-valuemax={ready.length}
                  aria-valuenow={done}
                  aria-label={`${track.title}: lessons completed`}
                >
                  <div className="h-full rounded-full bg-accent" style={{ width: `${pct}%` }} />
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
