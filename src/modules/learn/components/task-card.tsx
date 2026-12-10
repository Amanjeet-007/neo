"use client";

import { CheckCircle2, Eye, Lightbulb, Play, RotateCcw, ShieldCheck } from "lucide-react";
import { useRef, useState, type ReactNode } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { TaskLevel, VariantId } from "../learn.types";
import { learnProgress, useHydrated, useLearnProgress } from "../progress/progress-store";
import { CodeEditor } from "./code-editor";
import { describeFailure, OutputPanel, useRunner } from "./use-runner";

const LEVEL: Record<TaskLevel, { label: string; tone: "ok" | "warn" | "danger" }> = {
  easy: { label: "Easy", tone: "ok" },
  medium: { label: "Medium", tone: "warn" },
  hard: { label: "Hard", tone: "danger" },
};

/** Tries needed before the solution can be opened. */
const SOLUTION_AFTER = 3;

export function TaskCard({
  progressId,
  level,
  title,
  description,
  lang,
  starter,
  tests,
  hints,
  solution,
  solutionView,
}: {
  progressId: string;
  level: TaskLevel;
  title: string;
  description: ReactNode;
  lang: VariantId;
  starter: string;
  tests: string;
  hints: ReactNode[];
  solution: string | null;
  /** Highlighted solution, rendered on the server */
  solutionView: ReactNode;
}) {
  const hydrated = useHydrated();
  const saved = useLearnProgress().tasks[progressId];
  const [override, setOverride] = useState<string | null>(null);
  const [version, setVersion] = useState(0);
  const [hintsShown, setHintsShown] = useState(0);
  const [solutionOpen, setSolutionOpen] = useState(false);
  const edited = useRef<string | null>(null);
  const runner = useRunner(lang);

  // Saved code is only known after hydration; the editor remounts once when it becomes known.
  const initial = override ?? (hydrated ? saved?.code : undefined) ?? starter;
  const code = () => edited.current ?? initial;

  const attempts = saved?.attempts ?? 0;
  const solved = saved?.solved ?? false;
  const canSeeSolution = solution !== null && (solved || attempts >= SOLUTION_AFTER);

  const replaceCode = (next: string) => {
    edited.current = null;
    setOverride(next);
    setVersion((v) => v + 1);
  };

  const runOnly = async () => {
    const result = await runner.run({ code: code() });
    if (!result.ok) runner.append(describeFailure(result));
  };

  const check = async () => {
    const source = code();
    const result = await runner.run({ code: source, tests });
    if (result.ok) {
      runner.append({ kind: "success", text: "\n✓ All checks passed. Nice work!\n" });
      learnProgress.recordCheck(progressId, { level, code: source, passed: true });
    } else {
      runner.append(describeFailure(result));
      learnProgress.recordCheck(progressId, { level, code: source, passed: false });
    }
  };

  const openSolution = () => {
    learnProgress.markSolutionSeen(progressId, level);
    setSolutionOpen((o) => !o);
  };

  return (
    <section
      className={cn(
        "not-prose my-8 overflow-hidden rounded-2xl border bg-surface",
        solved ? "border-ok/50" : "border-border",
      )}
    >
      <header className="border-b border-border px-5 pt-4 pb-3">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone={LEVEL[level].tone}>{LEVEL[level].label}</Badge>
          <span className="label-mono">Practice</span>
          {hydrated && solved && (
            <span className="ml-auto flex items-center gap-1 text-xs font-medium text-ok">
              <CheckCircle2 size={14} /> Solved
            </span>
          )}
          {hydrated && !solved && saved?.sawSolution && (
            <span className="ml-auto flex items-center gap-1 text-xs text-muted">
              <Eye size={14} /> Solution seen
            </span>
          )}
        </div>
        <h3 className="mt-2 text-lg font-semibold tracking-tight">{title}</h3>
        <div className="lesson-prose mt-1 text-[15px] text-muted">{description}</div>
      </header>

      <CodeEditor
        key={`${hydrated}-${version}`}
        lang={lang}
        initial={initial}
        label={`${title}: your code`}
        onChange={(c) => {
          edited.current = c;
          runner.warm();
        }}
        onRun={check}
      />

      <div className="flex flex-wrap items-center gap-2 border-t border-border px-4 py-2.5">
        <Button size="sm" onClick={check} disabled={runner.running}>
          <ShieldCheck size={13} /> Check
        </Button>
        <Button size="sm" variant="secondary" onClick={runOnly} disabled={runner.running}>
          <Play size={13} /> Run
        </Button>
        <Button size="sm" variant="ghost" onClick={() => replaceCode(starter)} aria-label="Start over">
          <RotateCcw size={13} /> <span className="hidden sm:inline">Start over</span>
        </Button>
        <div className="ml-auto flex items-center gap-1.5">
          {hints.length > 0 && (
            <Button
              size="sm"
              variant="ghost"
              onClick={() => setHintsShown((n) => Math.min(n + 1, hints.length))}
              disabled={hintsShown >= hints.length}
            >
              <Lightbulb size={13} /> Hint {Math.min(hintsShown + 1, hints.length)}/{hints.length}
            </Button>
          )}
          {solution !== null && (
            <Button
              size="sm"
              variant="ghost"
              onClick={openSolution}
              disabled={!canSeeSolution}
              title={canSeeSolution ? undefined : `Unlocks after ${SOLUTION_AFTER} checks`}
            >
              <Eye size={13} />
              {canSeeSolution ? (solutionOpen ? "Hide solution" : "Solution") : `Solution (${Math.min(attempts, SOLUTION_AFTER)}/${SOLUTION_AFTER})`}
            </Button>
          )}
        </div>
      </div>

      <OutputPanel
        output={runner.output}
        status={runner.status}
        running={runner.running}
        empty="Write your code, then press Check (or Ctrl + Enter)."
      />

      {hintsShown > 0 && (
        <ol className="space-y-2 border-t border-border bg-accent-soft/40 px-5 py-3 text-sm">
          {hints.slice(0, hintsShown).map((hint, i) => (
            <li key={i} className="flex gap-2">
              <span className="font-mono text-xs text-accent">#{i + 1}</span>
              <div className="lesson-prose min-w-0 flex-1">{hint}</div>
            </li>
          ))}
        </ol>
      )}

      {solutionOpen && canSeeSolution && (
        <div className="border-t border-border">
          <div className="flex items-center justify-between px-4 pt-2.5">
            <span className="label-mono">One possible solution</span>
            <Button size="sm" variant="ghost" onClick={() => solution && replaceCode(solution)}>
              Copy into editor
            </Button>
          </div>
          {solutionView}
        </div>
      )}

    </section>
  );
}
