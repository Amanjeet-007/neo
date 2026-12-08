"use client";

import { Check, RotateCcw, X } from "lucide-react";
import { useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { learnProgress, useHydrated, useLearnProgress } from "../progress/progress-store";

export type QuizQuestion = {
  q: string;
  /** Highlighted code shown under the question, rendered on the server */
  codeView?: ReactNode;
  options: string[];
  /** Index of the correct option */
  answer: number;
  /** Why the answer is right, shown after answering */
  why?: string;
};

export function Quiz({ progressId, title, questions }: { progressId: string; title: string; questions: QuizQuestion[] }) {
  const [picked, setPicked] = useState<(number | null)[]>(() => questions.map(() => null));
  const [round, setRound] = useState(0);
  const hydrated = useHydrated();
  const best = useLearnProgress().quizzes[progressId];

  const answered = picked.filter((p) => p !== null).length;
  const correct = picked.filter((p, i) => p === questions[i].answer).length;
  const finished = answered === questions.length;

  const pick = (qi: number, oi: number) => {
    if (picked[qi] !== null) return;
    const next = picked.map((p, i) => (i === qi ? oi : p));
    setPicked(next);
    if (next.every((p) => p !== null)) {
      const score = next.filter((p, i) => p === questions[i].answer).length;
      learnProgress.saveQuiz(progressId, score, questions.length);
    }
  };

  const retry = () => {
    setPicked(questions.map(() => null));
    setRound((r) => r + 1);
  };

  return (
    <section className="not-prose my-8 rounded-2xl border border-border bg-surface">
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-5 py-3">
        <div>
          <span className="label-mono">Quick check</span>
          <h3 className="text-lg font-semibold tracking-tight">{title}</h3>
        </div>
        {hydrated && best && (
          <span className="text-xs text-muted">
            Best: {best.correct}/{best.total}
          </span>
        )}
      </header>

      <ol className="divide-y divide-border">
        {questions.map((question, qi) => {
          const choice = picked[qi];
          const done = choice !== null;
          return (
            <li key={`${round}-${qi}`} className="px-5 py-4">
              <p className="font-medium">
                <span className="mr-2 font-mono text-xs text-accent">{qi + 1}.</span>
                {question.q}
              </p>
              {question.codeView && <div className="mt-3 overflow-hidden rounded-xl border border-border">{question.codeView}</div>}
              <div className="mt-3 grid gap-2 sm:grid-cols-2" role="group" aria-label={`Answers for question ${qi + 1}`}>
                {question.options.map((option, oi) => {
                  const isAnswer = oi === question.answer;
                  const isPicked = oi === choice;
                  return (
                    <button
                      key={oi}
                      type="button"
                      onClick={() => pick(qi, oi)}
                      disabled={done}
                      aria-pressed={isPicked}
                      className={cn(
                        "flex items-start gap-2 rounded-xl border px-3 py-2.5 text-left text-sm transition",
                        !done && "border-border hover:border-fg/40 hover:bg-surface-2",
                        done && isAnswer && "border-ok/60 bg-ok/10",
                        done && isPicked && !isAnswer && "border-danger/60 bg-danger/10",
                        done && !isAnswer && !isPicked && "border-border opacity-60",
                      )}
                    >
                      <span className="mt-0.5 shrink-0">
                        {done && isAnswer ? (
                          <Check size={14} className="text-ok" />
                        ) : done && isPicked ? (
                          <X size={14} className="text-danger" />
                        ) : (
                          <span className="block h-3.5 w-3.5 rounded-full border border-border" />
                        )}
                      </span>
                      <OptionText text={option} />
                    </button>
                  );
                })}
              </div>
              {done && question.why && (
                <p className={cn("mt-3 text-sm", choice === question.answer ? "text-ok" : "text-muted")}>
                  {choice === question.answer ? "Correct. " : "Not quite. "}
                  <span className="text-muted">{question.why}</span>
                </p>
              )}
            </li>
          );
        })}
      </ol>

      {finished && (
        <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-5 py-3">
          <p className="text-sm">
            You got <strong>{correct}</strong> of {questions.length} right.
            {correct === questions.length ? " Perfect!" : " Read the explanations, then try again."}
          </p>
          <Button size="sm" variant="secondary" onClick={retry}>
            <RotateCcw size={13} /> Try again
          </Button>
        </footer>
      )}
    </section>
  );
}

/** An option written as `code` is shown in monospace. */
function OptionText({ text }: { text: string }) {
  const code = text.length > 1 && text.startsWith("`") && text.endsWith("`");
  return code ? <span className="font-mono text-[13px]">{text.slice(1, -1)}</span> : <span>{text}</span>;
}
