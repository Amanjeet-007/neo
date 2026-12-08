"use client";

import { ChevronLeft, ChevronRight, Pause, Play, RotateCcw } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/**
 * Step-by-step picture of an algorithm working on an array.
 * Lessons build the steps in MDX (often with a small loop in an `export const`).
 */
export type TraceStep = {
  array: (number | string)[];
  /** Named arrows above cells, e.g. { i: 0, j: 4 } */
  pointers?: Record<string, number>;
  /** Cells being looked at right now */
  active?: number[];
  /** Cells that are finished / already decided */
  done?: number[];
  /** Cells that match / the answer */
  found?: number[];
  /** Cells that are out of the picture (e.g. ruled out) */
  dim?: number[];
  /** Variables to show, e.g. { target: 7, total: 12 } */
  vars?: Record<string, string | number | boolean>;
  /** What happens in this step, in plain words */
  note: string;
};

const AUTOPLAY_MS = 1400;

export function ArrayTrace({ title, steps }: { title?: string; steps: TraceStep[] }) {
  const [i, setI] = useState(0);
  const [autoplay, setAutoplay] = useState(false);
  const last = steps.length - 1;
  const step = steps[Math.min(i, last)];
  // Playing stops by itself at the last step.
  const playing = autoplay && i < last;

  useEffect(() => {
    if (!playing) return;
    const t = setTimeout(() => setI((n) => Math.min(n + 1, last)), AUTOPLAY_MS);
    return () => clearTimeout(t);
  }, [playing, i, last]);

  if (!step) return null;

  const tone = (idx: number) =>
    step.found?.includes(idx)
      ? "border-ok bg-ok/15 text-fg"
      : step.active?.includes(idx)
        ? "border-accent bg-accent-soft text-fg"
        : step.done?.includes(idx)
          ? "border-border bg-surface-2 text-muted"
          : step.dim?.includes(idx)
            ? "border-border/60 text-muted/50"
            : "border-border bg-surface text-fg";

  const pointersAt = (idx: number) =>
    Object.entries(step.pointers ?? {})
      .filter(([, at]) => at === idx)
      .map(([name]) => name);

  return (
    <figure className="not-prose my-6 overflow-hidden rounded-2xl border border-border bg-surface">
      <figcaption className="flex items-center justify-between gap-3 border-b border-border px-4 py-2">
        <span className="label-mono truncate">
          <span className="text-accent">●</span> {title ?? "Step by step"}
        </span>
        <span className="font-mono text-xs text-muted tabular-nums">
          Step {i + 1}/{steps.length}
        </span>
      </figcaption>

      <div className="overflow-x-auto px-4 pt-4 pb-2">
        <ol className="flex w-max gap-1.5" aria-label="Array">
          {step.array.map((value, idx) => {
            const names = pointersAt(idx);
            return (
              <li key={idx} className="flex w-11 flex-col items-center sm:w-12">
                <span className="flex h-6 items-end text-[11px] font-semibold text-accent" aria-hidden={!names.length}>
                  {names.length > 0 && `${names.join(",")} ↓`}
                </span>
                <span
                  className={cn(
                    "flex h-11 w-11 items-center justify-center rounded-xl border-2 font-mono text-sm font-medium transition-colors sm:h-12 sm:w-12",
                    tone(idx),
                  )}
                  aria-label={`index ${idx}: ${value}${names.length ? `, pointer ${names.join(" and ")}` : ""}`}
                >
                  {String(value)}
                </span>
                <span className="mt-1 font-mono text-[11px] text-muted">{idx}</span>
              </li>
            );
          })}
        </ol>
      </div>

      {step.vars && Object.keys(step.vars).length > 0 && (
        <div className="flex flex-wrap gap-1.5 px-4 pb-1">
          {Object.entries(step.vars).map(([k, v]) => (
            <span key={k} className="rounded-full border border-border bg-surface-2 px-2.5 py-0.5 font-mono text-xs">
              {k} = <span className="font-semibold">{String(v)}</span>
            </span>
          ))}
        </div>
      )}

      <p className="min-h-[3.5rem] px-4 pt-2 pb-3 text-[15px]" aria-live="polite">
        {step.note}
      </p>

      <div className="flex items-center gap-1.5 border-t border-border px-3 py-2">
        <Button size="sm" variant="ghost" onClick={() => setI((n) => Math.max(n - 1, 0))} disabled={i === 0} aria-label="Previous step">
          <ChevronLeft size={15} /> <span className="hidden sm:inline">Back</span>
        </Button>
        <Button size="sm" onClick={() => setI((n) => Math.min(n + 1, last))} disabled={i >= last} aria-label="Next step">
          Next <ChevronRight size={15} />
        </Button>
        <Button
          size="sm"
          variant="ghost"
          onClick={() => {
            if (playing) return setAutoplay(false);
            if (i >= last) setI(0);
            setAutoplay(true);
          }}
          aria-label={playing ? "Pause" : "Play all steps"}
        >
          {playing ? <Pause size={14} /> : <Play size={14} />} <span className="hidden sm:inline">{playing ? "Pause" : "Play"}</span>
        </Button>
        <Button
          size="sm"
          variant="ghost"
          className="ml-auto"
          onClick={() => {
            setAutoplay(false);
            setI(0);
          }}
          aria-label="Start again"
        >
          <RotateCcw size={13} />
        </Button>
        <div className="hidden h-1 w-24 overflow-hidden rounded-full bg-surface-2 sm:block" aria-hidden>
          <div className="h-full rounded-full bg-accent transition-all" style={{ width: `${((i + 1) / steps.length) * 100}%` }} />
        </div>
      </div>
    </figure>
  );
}
