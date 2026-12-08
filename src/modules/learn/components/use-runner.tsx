"use client";

import { useCallback, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import type { VariantId } from "../learn.types";
import { runCode, warmUp, type RunResult } from "../runners/run-code";

export type OutputLine = { kind: "stdout" | "stderr" | "error" | "success" | "info"; text: string };

const MAX_CHARS = 20_000;

export function useRunner(lang: VariantId) {
  const [output, setOutput] = useState<OutputLine[]>([]);
  const [status, setStatus] = useState("");
  const [running, setRunning] = useState(false);
  const buffer = useRef<OutputLine[]>([]);
  const size = useRef(0);
  const frame = useRef<number | null>(null);

  const flush = useCallback(() => {
    frame.current = null;
    const lines = buffer.current;
    buffer.current = [];
    if (lines.length) setOutput((o) => [...o, ...lines]);
  }, []);

  const push = useCallback(
    (line: OutputLine) => {
      if (size.current > MAX_CHARS) return;
      size.current += line.text.length;
      buffer.current.push(
        size.current > MAX_CHARS ? { kind: "info", text: "\n… output cut off (too long)\n" } : line,
      );
      if (frame.current === null) frame.current = requestAnimationFrame(flush);
    },
    [flush],
  );

  const run = useCallback(
    async (payload: { code: string; tests?: string }): Promise<RunResult> => {
      setRunning(true);
      setOutput([]);
      buffer.current = [];
      size.current = 0;
      const result = await runCode(lang, payload, {
        onOutput: (stream, text) => push({ kind: stream, text }),
        onStatus: setStatus,
      });
      flush();
      setRunning(false);
      return result;
    },
    [lang, push, flush],
  );

  /** Shows output that is already known, without running anything. */
  const show = useCallback((lines: OutputLine[]) => setOutput(lines), []);
  const append = useCallback((line: OutputLine) => setOutput((o) => [...o, line]), []);
  const warm = useCallback(() => warmUp(lang), [lang]);

  return { output, status, running, run, show, append, warm };
}

const tone: Record<OutputLine["kind"], string> = {
  stdout: "text-fg",
  stderr: "text-warn",
  error: "text-danger",
  success: "text-ok",
  info: "text-muted",
};

export function OutputPanel({
  output,
  status,
  running,
  empty = "Press Run (or Ctrl + Enter) to see the output.",
}: {
  output: OutputLine[];
  status: string;
  running: boolean;
  empty?: string;
}) {
  return (
    <div className="border-t border-border bg-surface-2/50" aria-live="polite">
      <div className="flex items-center justify-between px-4 pt-2.5">
        <span className="label-mono">Output</span>
        {(running || status) && (
          <span className="flex items-center gap-1.5 text-xs text-muted">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-accent" />
            {status || "Running…"}
          </span>
        )}
      </div>
      <pre className="max-h-72 overflow-auto px-4 pt-1.5 pb-3 font-mono text-[13px] leading-relaxed whitespace-pre-wrap break-words">
        {output.length === 0 && !running ? (
          <span className="text-muted">{empty}</span>
        ) : (
          output.map((line, i) => (
            <span key={i} className={cn(tone[line.kind])}>
              {line.text}
            </span>
          ))
        )}
      </pre>
    </div>
  );
}

/** Turns a failed run into an output line. */
export function describeFailure(result: Exclude<RunResult, { ok: true }>): OutputLine {
  const prefix = result.stage === "tests" ? "✗ Check failed: " : "";
  return { kind: "error", text: `\n${prefix}${result.error}\n` };
}
