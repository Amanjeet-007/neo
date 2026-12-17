import { z } from "zod";
import type { SyncRoadmapRow } from "./stepstack.types";

/**
 * One synced roadmap, for the page where it can be read and edited on Neo. Pure functions: the service reads and
 * writes the database; this file only turns the stored JSON into a view and applies one change to it. The JSON is
 * the extension's own roadmap, so every change keeps the fields it does not know about, and follows the same
 * rules the extension uses (a completed step gets a revision date, its subtopics are ticked, ...).
 */

export type StepStatus = "not_started" | "in_progress" | "completed";

export type RoadmapNoteView = { id: string; title: string; snippet: string; at: number };
export type RoadmapSubView = { id: string; title: string; done: boolean };
export type RoadmapResourceView = { title: string; url: string };
export type RoadmapStepView = {
  id: string;
  title: string;
  description: string;
  status: StepStatus;
  estimatedHours: number | null;
  due: string;
  subtopics: RoadmapSubView[];
  resources: RoadmapResourceView[];
  notes: string;
  /** Next revision date ('YYYY-MM-DD') of a completed step, or "". */
  reviewDue: string;
  /** Notes filed under this step in StepStack (read here, edited in StepStack). */
  linkedNotes: RoadmapNoteView[];
};
export type RoadmapPhaseView = { id: string; title: string; description: string; steps: RoadmapStepView[] };
export type RoadmapView = {
  id: string;
  title: string;
  description: string;
  phases: RoadmapPhaseView[];
  done: number;
  total: number;
};

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const MAX_NOTES_CHARS = 20_000;
const STATUSES = ["not_started", "in_progress", "completed"] as const;

export const roadmapChangeSchema = z.discriminatedUnion("op", [
  /** `today` is the person's own date (YYYY-MM-DD): the first revision of a newly completed step is the day after. */
  z.object({
    op: z.literal("status"),
    stepId: z.string().min(1).max(100),
    status: z.enum(STATUSES),
    today: z.string().regex(DATE).optional(),
  }),
  z.object({ op: z.literal("sub"), stepId: z.string().min(1).max(100), subId: z.string().min(1).max(100), done: z.boolean() }),
  z.object({ op: z.literal("notes"), stepId: z.string().min(1).max(100), notes: z.string().max(MAX_NOTES_CHARS) }),
]);
export type RoadmapChange = z.input<typeof roadmapChangeSchema>;

const obj = (v: unknown): Record<string, unknown> => (v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : {});
const list = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const text = (v: unknown, max = 200): string => (typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, max) : "");
const date = (v: unknown): string => (typeof v === "string" && DATE.test(v.trim()) ? v.trim() : "");
const httpUrl = (v: unknown): string => (typeof v === "string" && /^https?:\/\//i.test(v.trim()) ? v.trim().slice(0, 500) : "");

const addDay = (ymd: string): string => {
  const d = new Date(`${ymd}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
};

/** A note's title the way StepStack shows it: its name, else its first real line. */
function noteTitle(n: Record<string, unknown>): string {
  const first = (s: unknown) =>
    String(typeof s === "string" ? s : "")
      .split("\n")
      .map((l) => l.replace(/^(?:#{1,6}\s+|>\s*|[-*+]\s+|\d+[.)]\s+)/, "").trim())
      .find((l) => l && !l.startsWith("![")) ?? "";
  return text(n.name, 90) || text(first(n.text), 90) || text(first(n.quote), 90) || text(n.title, 90) || "Untitled note";
}

const plainText = (t: unknown): string =>
  String(typeof t === "string" ? t : "")
    .replace(/!\[[^\]]*\]\(ss-img:[\w-]+\)/g, "")
    .replace(/```/g, "")
    .replace(/(\*\*|__|~~|==|[*`])/g, "")
    .replace(/\s+/g, " ")
    .trim();

/** The roadmap as the page shows it. `inbox` is the synced list of notes (some are filed under steps of this roadmap). */
export function buildRoadmapView(row: SyncRoadmapRow, inbox: unknown): RoadmapView {
  const rm = obj(row.data);
  const notesByStep = new Map<string, RoadmapNoteView[]>();
  for (const raw of list(inbox)) {
    const n = obj(raw);
    if (n.rmId !== row.id || typeof n.stepId !== "string") continue;
    const view: RoadmapNoteView = {
      id: text(n.id, 100),
      title: noteTitle(n),
      snippet: plainText(n.text || n.quote).slice(0, 240),
      at: typeof n.updatedAt === "number" ? n.updatedAt : typeof n.at === "number" ? n.at : 0,
    };
    notesByStep.set(n.stepId, [...(notesByStep.get(n.stepId) ?? []), view]);
  }

  let done = 0;
  let total = 0;
  const phases: RoadmapPhaseView[] = list(rm.phases).map((p, pi) => {
    const phase = obj(p);
    const steps: RoadmapStepView[] = list(phase.steps).map((s, si) => {
      const step = obj(s);
      total++;
      const status: StepStatus = STATUSES.includes(step.status as StepStatus) ? (step.status as StepStatus) : "not_started";
      if (status === "completed") done++;
      const id = text(step.id, 100) || `s${pi}_${si}`;
      return {
        id,
        title: text(step.title) || "Untitled step",
        description: text(step.description, 600),
        status,
        estimatedHours: typeof step.estimatedHours === "number" && step.estimatedHours > 0 ? step.estimatedHours : null,
        due: date(step.dueDate),
        subtopics: list(step.subtopics)
          .map(obj)
          .filter((x) => text(x.id) && text(x.title))
          .map((x) => ({ id: text(x.id, 100), title: text(x.title, 80), done: x.done === true })),
        resources: list(step.resources)
          .map(obj)
          .filter((x) => httpUrl(x.url))
          .slice(0, 20)
          .map((x) => ({ title: text(x.title, 100) || httpUrl(x.url), url: httpUrl(x.url) })),
        notes: typeof step.notes === "string" ? step.notes.slice(0, MAX_NOTES_CHARS) : "",
        reviewDue: status === "completed" ? date(obj(step.review).due) : "",
        linkedNotes: (notesByStep.get(id) ?? []).sort((a, b) => b.at - a.at).slice(0, 20),
      };
    });
    return { id: text(phase.id, 100) || `p${pi}`, title: text(phase.title) || `Phase ${pi + 1}`, description: text(phase.description, 400), steps };
  });

  return { id: row.id, title: text(rm.title) || "Untitled roadmap", description: text(rm.description, 600), phases, done, total };
}

/**
 * Applies one change to a copy of the roadmap JSON. Returns null when the step (or subtopic) is not there any more.
 * `stamp` is the new updatedAt (ms) and `now` the real time, used for the first revision date.
 */
export function applyRoadmapChange(
  data: Record<string, unknown>,
  change: z.output<typeof roadmapChangeSchema>,
  stamp: number,
  now: Date,
): Record<string, unknown> | null {
  const next = structuredClone(data);
  const step = list(next.phases)
    .flatMap((p) => list(obj(p).steps))
    .map(obj)
    .find((s) => s.id === change.stepId);
  if (!step) return null;

  if (change.op === "status") {
    const was = step.status;
    step.status = change.status;
    if (change.status === "completed") {
      // Same as the extension: finishing a step ticks its subtopics and schedules the first revision for tomorrow.
      for (const sub of list(step.subtopics)) obj(sub).done = true;
      if (was !== "completed" && !date(obj(step.review).due)) {
        const today = change.today ?? now.toISOString().slice(0, 10);
        step.review = { due: addDay(today), interval: 1, ease: 2.5, reps: 0, lapses: 0, last: 0 };
      }
    } else if (was === "completed") {
      delete step.review;
    }
  } else if (change.op === "sub") {
    const sub = list(step.subtopics).map(obj).find((x) => x.id === change.subId);
    if (!sub) return null;
    sub.done = change.done;
  } else {
    step.notes = change.notes;
  }

  next.updatedAt = stamp;
  return next;
}
