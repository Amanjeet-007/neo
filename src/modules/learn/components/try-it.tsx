"use client";

import { Play, RotateCcw } from "lucide-react";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { VARIANTS, type VariantId } from "../learn.types";
import { CodeEditor } from "./code-editor";
import { describeFailure, OutputPanel, useRunner, type OutputLine } from "./use-runner";

/**
 * Editable, runnable example ("Try it yourself"). While the code is unchanged, Run shows
 * the `saved` output at once; Python is only downloaded for code that really has to run.
 */
export function TryIt({
  lang,
  code,
  title,
  saved,
}: {
  lang: VariantId;
  code: string;
  title?: string;
  saved?: OutputLine[];
}) {
  const current = useRef(code);
  const [version, setVersion] = useState(0);
  const runner = useRunner(lang);

  const mustRun = () => !saved || current.current !== code;
  const warmIfNeeded = () => {
    if (mustRun()) runner.warm();
  };

  const run = async () => {
    if (runner.running) return;
    if (saved && !mustRun()) return runner.show(saved);
    const result = await runner.run({ code: current.current });
    if (!result.ok) runner.append(describeFailure(result));
  };

  const reset = () => {
    current.current = code;
    setVersion((v) => v + 1);
  };

  return (
    <div className="not-prose my-6 overflow-hidden rounded-2xl border border-border bg-surface" onPointerEnter={warmIfNeeded}>
      <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-2">
        <span className="label-mono truncate">
          <span className="text-accent">●</span> {title ?? "Try it"} · {VARIANTS[lang].label}
        </span>
        <div className="flex items-center gap-1.5">
          <Button variant="ghost" size="sm" onClick={reset} aria-label="Reset code">
            <RotateCcw size={13} /> <span className="hidden sm:inline">Reset</span>
          </Button>
          <Button size="sm" onClick={run} disabled={runner.running}>
            <Play size={13} /> Run
          </Button>
        </div>
      </div>
      <CodeEditor
        key={version}
        lang={lang}
        initial={code}
        label={`${title ?? "Example"} code editor`}
        onChange={(c) => {
          current.current = c;
          warmIfNeeded();
        }}
        onRun={run}
        onFocus={warmIfNeeded}
      />
      <OutputPanel output={runner.output} status={runner.status} running={runner.running} />
    </div>
  );
}
