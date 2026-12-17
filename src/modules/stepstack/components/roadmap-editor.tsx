"use client";

import { Check, ChevronDown, Circle, CircleDot, ExternalLink, NotebookText, RefreshCw } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { changeStepstackRoadmapAction } from "../stepstack.actions";
import type { RoadmapChange, RoadmapStepView, RoadmapView, StepStatus } from "../stepstack.roadmap";

const ymd = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

const niceDate = (iso: string) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });

const STATUS_LABEL: Record<StepStatus, string> = {
  not_started: "Not started",
  in_progress: "In progress",
  completed: "Completed",
};

/** What the person sees before the server answers: the same change, applied locally. */
function applyLocal(rm: RoadmapView, stepId: string, fn: (s: RoadmapStepView) => RoadmapStepView): RoadmapView {
  let done = 0;
  const phases = rm.phases.map((p) => ({
    ...p,
    steps: p.steps.map((s) => {
      const next = s.id === stepId ? fn(s) : s;
      if (next.status === "completed") done++;
      return next;
    }),
  }));
  return { ...rm, phases, done };
}

/**
 * One roadmap, readable and editable on the web: tick steps and subtopics, change a step's status, write its notes,
 * see its revision date and the notes filed under it in StepStack. Changes are saved at once and reach StepStack at
 * its next sync.
 */
export function RoadmapEditor({ roadmap }: { roadmap: RoadmapView }) {
  const router = useRouter();
  const [rm, setRm] = useState(roadmap);
  const [error, setError] = useState("");
  const [, startTransition] = useTransition();
  const pct = rm.total ? Math.round((rm.done / rm.total) * 100) : 0;

  /** Shows the change now, saves it, and goes back to what the server has if saving fails. */
  function save(stepId: string, local: (s: RoadmapStepView) => RoadmapStepView, change: RoadmapChange) {
    const before = rm;
    setError("");
    setRm((cur) => applyLocal(cur, stepId, local));
    startTransition(async () => {
      const res = await changeStepstackRoadmapAction(rm.id, change);
      if (!res.ok) {
        setRm(before);
        setError(res.error);
        router.refresh();
      }
    });
  }

  const setStatus = (s: RoadmapStepView, status: StepStatus) =>
    save(
      s.id,
      (x) => ({
        ...x,
        status,
        subtopics: status === "completed" ? x.subtopics.map((t) => ({ ...t, done: true })) : x.subtopics,
        reviewDue: status === "completed" ? x.reviewDue : "",
      }),
      { op: "status", stepId: s.id, status, today: ymd(new Date()) },
    );

  return (
    <div>
      <div className="rounded-3xl border border-border bg-surface p-5 sm:p-6">
        <h1 className="text-2xl font-semibold tracking-tight break-words sm:text-3xl">{rm.title}</h1>
        {rm.description && <p className="mt-1 text-sm text-muted">{rm.description}</p>}
        <div className="mt-4 flex items-center gap-3">
          <div
            className="h-2 flex-1 overflow-hidden rounded-full bg-surface-2"
            role="progressbar"
            aria-valuenow={pct}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Progress"
          >
            <div className="h-full rounded-full bg-accent transition-all" style={{ width: `${pct}%` }} />
          </div>
          <span className="shrink-0 font-mono text-xs text-muted">
            {rm.done}/{rm.total} · {pct}%
          </span>
        </div>
        <p className="mt-3 flex items-center gap-1.5 text-xs text-muted">
          <RefreshCw size={12} aria-hidden /> Changes here reach StepStack the next time it syncs.
        </p>
      </div>

      {error && (
        <p role="alert" className="mt-4 rounded-2xl border border-danger/40 bg-danger/10 px-4 py-3 text-sm text-danger">
          {error}
        </p>
      )}

      <div className="mt-6 space-y-6">
        {rm.phases.map((phase) => (
          <section key={phase.id} aria-label={phase.title}>
            <h2 className="text-lg font-semibold tracking-tight">{phase.title}</h2>
            {phase.description && <p className="mt-0.5 text-sm text-muted">{phase.description}</p>}
            <ul className="mt-3 divide-y divide-border overflow-hidden rounded-2xl border border-border bg-surface">
              {phase.steps.map((step) => (
                <StepItem
                  key={step.id}
                  step={step}
                  onStatus={(status) => setStatus(step, status)}
                  onSub={(subId, done) =>
                    save(
                      step.id,
                      (x) => ({ ...x, subtopics: x.subtopics.map((t) => (t.id === subId ? { ...t, done } : t)) }),
                      { op: "sub", stepId: step.id, subId, done },
                    )
                  }
                  onNotes={(notes) => save(step.id, (x) => ({ ...x, notes }), { op: "notes", stepId: step.id, notes })}
                />
              ))}
              {phase.steps.length === 0 && <li className="px-4 py-3 text-sm text-muted">No steps in this phase.</li>}
            </ul>
          </section>
        ))}
        {rm.phases.length === 0 && <p className="text-sm text-muted">This roadmap has no phases yet.</p>}
      </div>
    </div>
  );
}

function StepItem({
  step,
  onStatus,
  onSub,
  onNotes,
}: {
  step: RoadmapStepView;
  onStatus: (s: StepStatus) => void;
  onSub: (subId: string, done: boolean) => void;
  onNotes: (notes: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(step.notes);
  const done = step.status === "completed";
  const dirty = draft !== step.notes;
  const subDone = step.subtopics.filter((t) => t.done).length;

  return (
    <li className="px-3 py-2.5 sm:px-4">
      <div className="flex items-start gap-3">
        <button
          type="button"
          onClick={() => onStatus(done ? "not_started" : "completed")}
          aria-label={done ? `Mark "${step.title}" not done` : `Mark "${step.title}" done`}
          className="mt-0.5 shrink-0 rounded-full text-muted transition hover:text-accent"
        >
          {done ? (
            <span className="grid h-5 w-5 place-items-center rounded-full bg-ok text-bg">
              <Check size={13} strokeWidth={3} />
            </span>
          ) : step.status === "in_progress" ? (
            <CircleDot size={20} className="text-accent" />
          ) : (
            <Circle size={20} />
          )}
        </button>
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          className="flex min-w-0 flex-1 items-start gap-2 text-left"
        >
          <span className="min-w-0 flex-1">
            <span className={cn("block text-sm break-words", done && "text-muted line-through")}>{step.title}</span>
            <span className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-muted">
              {step.status === "in_progress" && <span className="text-accent">In progress</span>}
              {step.due && !done && <span>Due {niceDate(step.due)}</span>}
              {step.reviewDue && <span>Revise {niceDate(step.reviewDue)}</span>}
              {step.subtopics.length > 0 && (
                <span>
                  {subDone}/{step.subtopics.length} subtopics
                </span>
              )}
              {(step.notes || step.linkedNotes.length > 0) && (
                <span className="inline-flex items-center gap-1">
                  <NotebookText size={11} aria-hidden /> notes
                </span>
              )}
            </span>
          </span>
          <ChevronDown size={16} className={cn("mt-0.5 shrink-0 text-muted transition", open && "rotate-180")} aria-hidden />
        </button>
      </div>

      {open && (
        <div className="mt-3 space-y-4 pl-8 text-sm">
          {step.description && <p className="text-muted">{step.description}</p>}

          <div className="flex flex-wrap items-center gap-2">
            <label htmlFor={`st-${step.id}`} className="text-xs text-muted">
              Status
            </label>
            <select
              id={`st-${step.id}`}
              value={step.status}
              onChange={(e) => onStatus(e.target.value as StepStatus)}
              className="rounded-full border border-border bg-bg px-3 py-1 text-sm"
            >
              {(Object.keys(STATUS_LABEL) as StepStatus[]).map((s) => (
                <option key={s} value={s}>
                  {STATUS_LABEL[s]}
                </option>
              ))}
            </select>
            {step.estimatedHours !== null && <span className="text-xs text-muted">about {step.estimatedHours} h</span>}
          </div>

          {step.subtopics.length > 0 && (
            <ul className="space-y-1.5">
              {step.subtopics.map((t) => (
                <li key={t.id}>
                  <label className="flex cursor-pointer items-start gap-2">
                    <input
                      type="checkbox"
                      checked={t.done}
                      onChange={(e) => onSub(t.id, e.target.checked)}
                      className="mt-1 h-4 w-4 accent-accent"
                    />
                    <span className={cn("break-words", t.done && "text-muted line-through")}>{t.title}</span>
                  </label>
                </li>
              ))}
            </ul>
          )}

          {step.resources.length > 0 && (
            <ul className="space-y-1">
              {step.resources.map((r) => (
                <li key={r.url}>
                  <a
                    href={r.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 break-all text-accent underline"
                  >
                    <ExternalLink size={12} aria-hidden /> {r.title}
                  </a>
                </li>
              ))}
            </ul>
          )}

          <div>
            <label htmlFor={`nt-${step.id}`} className="text-xs font-medium text-muted">
              Notes for this step
            </label>
            <textarea
              id={`nt-${step.id}`}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              rows={4}
              maxLength={20000}
              placeholder="Write what you learned here."
              className="mt-1 w-full rounded-2xl border border-border bg-bg px-3 py-2 text-sm"
            />
            <div className="mt-2 flex items-center gap-3">
              <Button size="sm" disabled={!dirty} onClick={() => onNotes(draft)}>
                Save notes
              </Button>
              {dirty && (
                <button type="button" onClick={() => setDraft(step.notes)} className="text-xs text-muted underline">
                  Undo
                </button>
              )}
            </div>
          </div>

          {step.linkedNotes.length > 0 && (
            <div>
              <p className="text-xs font-medium text-muted">Notes from StepStack filed under this step</p>
              <ul className="mt-1.5 space-y-2">
                {step.linkedNotes.map((n) => (
                  <li key={n.id} className="rounded-xl border border-border bg-bg px-3 py-2">
                    <p className="font-medium break-words">{n.title}</p>
                    {n.snippet && <p className="mt-0.5 text-xs text-muted break-words">{n.snippet}</p>}
                  </li>
                ))}
              </ul>
              <p className="mt-1.5 text-xs text-muted">Edit these in StepStack. They are shown here to read.</p>
            </div>
          )}
        </div>
      )}
    </li>
  );
}
