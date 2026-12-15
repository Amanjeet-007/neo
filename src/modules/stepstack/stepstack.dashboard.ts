import type { SyncRoadmapRow } from "./stepstack.types";

/**
 * What the web dashboard shows, built from what StepStack synced to Neo. Dates stay as the extension's
 * 'YYYY-MM-DD' strings: the browser decides what "today" is, in the person's own time zone.
 */
export type DashboardTask = { id: string; title: string; due: string; done: boolean; doneAt: number | null; roadmap: string | null };

export type DashboardStep = { title: string; phase: string; roadmap: string; due: string; status: "not_started" | "in_progress" };

export type DashboardRoadmap = {
  id: string;
  title: string;
  done: number;
  total: number;
  /** The next steps that are not completed, in the roadmap's own order. */
  next: DashboardStep[];
};

export type DashboardData = {
  roadmaps: DashboardRoadmap[];
  tasks: DashboardTask[];
  /** Steps with a due date that are not completed yet, across all roadmaps. */
  dueSteps: DashboardStep[];
  /** { 'YYYY-MM-DD': activity count } — the streak log. */
  activity: Record<string, number>;
  /** When StepStack last synced (ISO), or null when it never did. */
  syncedAt: string | null;
};

export type DashboardResult =
  | { status: "ok"; data: DashboardData }
  /** Synced data exists, but sync (and so the dashboard) needs Premium while the free limits are on. */
  | { status: "premium_needed" }
  /** Nothing has been synced to Neo yet. */
  | { status: "empty" };

const NEXT_STEPS = 3;
const MAX_TASKS = 300;
const MAX_DUE_STEPS = 200;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

const obj = (v: unknown): Record<string, unknown> => (v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : {});
const list = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const text = (v: unknown, max = 200): string => (typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, max) : "");
const date = (v: unknown): string => (typeof v === "string" && DATE.test(v.trim()) ? v.trim() : "");

/** Turns the synced roadmaps and state into the dashboard's view. Unknown or broken fields are skipped. */
export function buildDashboard(
  rows: SyncRoadmapRow[],
  state: Record<string, unknown> | null,
  syncedAt: string | null,
): DashboardData {
  const live = rows
    .filter((r) => !r.deleted)
    .sort((a, b) => Number(b.updated_at) - Number(a.updated_at));

  const roadmaps: DashboardRoadmap[] = [];
  const dueSteps: DashboardStep[] = [];
  const titleById = new Map<string, string>();

  for (const row of live) {
    const rm = obj(row.data);
    const title = text(rm.title) || "Untitled roadmap";
    titleById.set(row.id, title);
    let done = 0;
    let total = 0;
    const next: DashboardStep[] = [];
    for (const p of list(rm.phases)) {
      const phase = obj(p);
      const phaseTitle = text(phase.title);
      for (const s of list(phase.steps)) {
        const step = obj(s);
        total++;
        if (step.status === "completed") {
          done++;
          continue;
        }
        const item: DashboardStep = {
          title: text(step.title) || "Untitled step",
          phase: phaseTitle,
          roadmap: title,
          due: date(step.dueDate),
          status: step.status === "in_progress" ? "in_progress" : "not_started",
        };
        if (next.length < NEXT_STEPS) next.push(item);
        if (item.due && dueSteps.length < MAX_DUE_STEPS) dueSteps.push(item);
      }
    }
    roadmaps.push({ id: row.id, title, done, total, next });
  }

  const s = obj(state);
  const tasks: DashboardTask[] = list(s.tasks)
    .map(obj)
    .filter((t) => text(t.id) && text(t.title))
    .slice(0, MAX_TASKS)
    .map((t) => ({
      id: text(t.id, 100),
      title: text(t.title, 140),
      due: date(t.due),
      done: t.done === true,
      doneAt: typeof t.doneAt === "number" ? t.doneAt : null,
      roadmap: (typeof t.rmId === "string" && titleById.get(t.rmId)) || null,
    }));

  const activity: Record<string, number> = {};
  for (const [k, v] of Object.entries(obj(obj(s.activity).log))) {
    if (DATE.test(k) && typeof v === "number" && v > 0) activity[k] = v;
  }

  return { roadmaps, tasks, dueSteps, activity, syncedAt };
}
