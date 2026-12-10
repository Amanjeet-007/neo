import { z } from "zod";
import type { TaskLevel, VariantId } from "../learn.types";
import { progressKey } from "./progress-keys";

/**
 * A learner's progress as one JSON document. The same shape is kept in
 * localStorage (guests) and in Supabase `learn_progress.data` (signed in).
 *
 * Every entry carries `at` (ISO time of the last change), so two copies can be
 * merged without losing work: see `mergeProgress`.
 */

export const LIMITS = {
  entries: 5000, // per map
  codeChars: 20_000, // saved code per task
  activityDays: 400,
  bytes: 1_000_000, // whole document, as JSON
};

const at = z.string().max(40);
const key = z.string().min(1).max(200);
const capped = <T extends z.ZodType>(value: T) =>
  z.record(key, value).refine((r) => Object.keys(r).length <= LIMITS.entries, "Too many entries");

const lessonSchema = z.object({ done: z.boolean(), at });
const taskSchema = z.object({
  solved: z.boolean(),
  attempts: z.number().int().min(0).max(1_000_000),
  sawSolution: z.boolean(),
  level: z.enum(["easy", "medium", "hard"]).optional(),
  code: z.string().max(LIMITS.codeChars).optional(),
  at,
});
const quizSchema = z.object({
  correct: z.number().int().min(0).max(1000),
  total: z.number().int().min(1).max(1000),
  at,
});
const prefSchema = z.object({
  variant: z.enum(["python", "javascript", "sql"]),
  lesson: z.string().max(200).optional(),
  at,
});

export const progressSchema = z.object({
  version: z.literal(2),
  /** `${track}/${lesson}` */
  lessons: capped(lessonSchema),
  /** `${track}/${lesson}/${task}/${variant}` */
  tasks: capped(taskSchema),
  /** `${track}/${lesson}/${quiz}`: best score */
  quizzes: capped(quizSchema),
  /** per track: chosen language and last lesson opened */
  prefs: capped(prefSchema),
  /** local date `YYYY-MM-DD` → number of things done that day (lessons, checks, quizzes) */
  activity: z
    .record(z.string().regex(/^\d{4}-\d{2}-\d{2}$/), z.number().int().min(0).max(1_000_000))
    .refine((r) => Object.keys(r).length <= LIMITS.activityDays + 10, "Too many days"),
});

export type LearnProgress = z.infer<typeof progressSchema>;
export type TaskProgress = LearnProgress["tasks"][string];

export const EMPTY_PROGRESS: LearnProgress = {
  version: 2,
  lessons: {},
  tasks: {},
  quizzes: {},
  prefs: {},
  activity: {},
};

const EPOCH = new Date(0).toISOString();

/** Phase 1 (version 1) stored plain values without timestamps. */
function migrate(raw: unknown): unknown {
  if (!raw || typeof raw !== "object" || (raw as { version?: number }).version !== 1) return raw;
  const v1 = raw as {
    lessons?: Record<string, string>;
    tasks?: Record<string, { solved: boolean; attempts: number; sawSolution: boolean; code?: string }>;
    quizzes?: Record<string, { correct: number; total: number }>;
    variants?: Record<string, VariantId>;
    last?: Record<string, { variant: VariantId; lesson: string }>;
  };
  const map = <A, B>(r: Record<string, A> | undefined, f: (a: A, k: string) => B) =>
    Object.fromEntries(Object.entries(r ?? {}).map(([k, v]) => [k, f(v, k)]));
  return {
    version: 2,
    lessons: map(v1.lessons, (date) => ({ done: true, at: date || EPOCH })),
    tasks: map(v1.tasks, (t) => ({ ...t, at: EPOCH })),
    quizzes: map(v1.quizzes, (q) => ({ ...q, at: EPOCH })),
    prefs: map(v1.variants, (variant, track) => ({ variant, lesson: v1.last?.[track]?.lesson, at: EPOCH })),
    activity: {},
  };
}

/** Validates unknown data (localStorage, a request body). Returns null when it is not valid progress. */
export function parseProgress(raw: unknown): LearnProgress | null {
  const result = progressSchema.safeParse(migrate(raw));
  return result.success ? result.data : null;
}

const later = <T extends { at: string }>(a: T | undefined, b: T | undefined): T | undefined =>
  !a ? b : !b ? a : b.at > a.at ? b : a;

function mergeMap<T>(a: Record<string, T>, b: Record<string, T>, pick: (x: T | undefined, y: T | undefined) => T) {
  const out: Record<string, T> = {};
  for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) out[k] = pick(a[k], b[k]);
  return out;
}

/**
 * Combines two copies of progress (this browser + the account, or two tabs).
 * Merging never loses work: solved stays solved, best quiz score wins,
 * and for everything else the most recent change wins.
 */
export function mergeProgress(a: LearnProgress, b: LearnProgress): LearnProgress {
  return {
    version: 2,
    lessons: mergeMap(a.lessons, b.lessons, (x, y) => later(x, y)!),
    tasks: mergeMap(a.tasks, b.tasks, (x, y) => {
      if (!x || !y) return (x ?? y)!;
      const newest = later(x, y)!;
      return {
        solved: x.solved || y.solved,
        attempts: Math.max(x.attempts, y.attempts),
        sawSolution: x.sawSolution || y.sawSolution,
        level: x.level ?? y.level,
        code: newest.code ?? x.code ?? y.code,
        at: newest.at,
      };
    }),
    quizzes: mergeMap(a.quizzes, b.quizzes, (x, y) => {
      if (!x || !y) return (x ?? y)!;
      if (x.correct !== y.correct) return x.correct > y.correct ? x : y;
      return later(x, y)!;
    }),
    prefs: mergeMap(a.prefs, b.prefs, (x, y) => later(x, y)!),
    activity: trimActivity(mergeMap(a.activity, b.activity, (x, y) => Math.max(x ?? 0, y ?? 0))),
  };
}

function trimActivity(activity: Record<string, number>) {
  const days = Object.keys(activity).sort();
  if (days.length <= LIMITS.activityDays) return activity;
  return Object.fromEntries(days.slice(-LIMITS.activityDays).map((d) => [d, activity[d]]));
}

/** JSON with sorted keys, so two equal documents give the same string. */
export function stableStringify(value: unknown): string {
  return JSON.stringify(value, (_k, v) =>
    v && typeof v === "object" && !Array.isArray(v)
      ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, (v as Record<string, unknown>)[k]]))
      : v,
  );
}

// ── Reading progress ───────────────────────────────────────

export function isLessonDone(p: LearnProgress, track: string, lesson: string): boolean {
  return p.lessons[progressKey.lesson(track, lesson)]?.done === true;
}

export function preferredVariant(p: LearnProgress, track: string): VariantId | undefined {
  return p.prefs[track]?.variant;
}

export function lastLesson(p: LearnProgress, track: string): string | undefined {
  return p.prefs[track]?.lesson;
}

export function solvedTasks(p: LearnProgress, track?: string) {
  const counts: Record<TaskLevel | "total", number> = { easy: 0, medium: 0, hard: 0, total: 0 };
  for (const [k, t] of Object.entries(p.tasks)) {
    if (!t.solved || (track && !k.startsWith(`${track}/`))) continue;
    counts.total++;
    if (t.level) counts[t.level]++;
  }
  return counts;
}

// ── Days and streaks (in the learner's own time zone) ──────

export function dayKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function addDays(day: string, n: number): string {
  const [y, m, d] = day.split("-").map(Number);
  return dayKey(new Date(y, m - 1, d + n));
}

/**
 * Current streak: consecutive active days ending today, or ending yesterday
 * (the learner still has today to keep it going). Best: the longest run ever.
 */
export function streaks(activity: Record<string, number>, today = dayKey()) {
  const active = (day: string) => (activity[day] ?? 0) > 0;

  let current = 0;
  let day = active(today) ? today : addDays(today, -1);
  while (active(day)) {
    current++;
    day = addDays(day, -1);
  }

  let best = 0;
  let run = 0;
  let prev: string | null = null;
  for (const d of Object.keys(activity).filter(active).sort()) {
    run = prev && addDays(prev, 1) === d ? run + 1 : 1;
    best = Math.max(best, run);
    prev = d;
  }

  return { current, best: Math.max(best, current), activeToday: active(today) };
}
