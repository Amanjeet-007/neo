"use client";

import { ArrowRight, Check, CheckCircle2, Circle, Lock } from "lucide-react";
import { useEffect } from "react";
import { Button, ButtonLink } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { Track } from "../learn.types";
import { isLessonDone } from "../progress/progress-model";
import { learnProgress, useHydrated, useLearnProgress } from "../progress/progress-store";
import { usePremiumAccess } from "./use-premium-access";
import { LessonLink, lessonHref, useVariant } from "./variant";

/** Remembers the lesson and language for "Continue" (also when the language is switched). */
export function VisitTracker({ track, lesson }: { track: string; lesson: string }) {
  const variant = useVariant();
  useEffect(() => {
    learnProgress.visitLesson(track, variant, lesson);
  }, [track, variant, lesson]);
  return null;
}

export function CompleteLesson({
  track,
  lesson,
  next,
}: {
  track: string;
  lesson: string;
  next: { slug: string; title: string } | null;
}) {
  const hydrated = useHydrated();
  const variant = useVariant();
  const nextHref = next ? lessonHref(track, variant, next.slug) : "";
  const done = isLessonDone(useLearnProgress(), track, lesson);

  if (hydrated && done) {
    return (
      <div className="flex flex-wrap items-center gap-3">
        <span className="flex items-center gap-1.5 text-sm font-medium text-ok">
          <CheckCircle2 size={16} /> Lesson complete
        </span>
        <button
          type="button"
          onClick={() => learnProgress.uncompleteLesson(track, lesson)}
          className="text-xs text-muted underline-offset-2 hover:underline"
        >
          Mark as not done
        </button>
        {next && (
          <ButtonLink href={nextHref} className="ml-auto">
            Next: {next.title} <ArrowRight size={15} />
          </ButtonLink>
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      <p className="text-sm text-muted">Finished the reading, the quiz and the practice?</p>
      {next ? (
        <ButtonLink
          href={nextHref}
          className="ml-auto"
          onClick={() => learnProgress.completeLesson(track, lesson)}
        >
          <Check size={15} /> Complete & continue
        </ButtonLink>
      ) : (
        <Button className="ml-auto" onClick={() => learnProgress.completeLesson(track, lesson)}>
          <Check size={15} /> Mark as complete
        </Button>
      )}
    </div>
  );
}

/**
 * Lesson list with ticks for finished lessons. A language switch doesn't re-render
 * the list: only each link (LessonLink) updates its address.
 */
export function LessonNav({ track, current }: { track: Track; current: string }) {
  const hydrated = useHydrated();
  const hasPremium = usePremiumAccess();
  const progress = useLearnProgress();

  return (
    <nav aria-label={`${track.title} lessons`} className="min-w-0 space-y-5 overflow-hidden">
      {track.modules.map((module, mi) => (
        <div key={module.slug} className="min-w-0">
          <p className="label-mono mb-1.5">
            {String(mi).padStart(2, "0")} · {module.title}
          </p>
          <ul className="space-y-0.5">
            {module.lessons.map((lesson) => {
              const done = hydrated && isLessonDone(progress, track.slug, lesson.slug);
              const active = lesson.slug === current;
              if (!lesson.ready) {
                return (
                  <li key={lesson.slug} className="flex items-start gap-2 px-2 py-1 text-sm text-muted/60">
                    <Lock size={12} className="mt-0.5 shrink-0" /> <span className="min-w-0 flex-1">{lesson.title}</span>
                  </li>
                );
              }
              return (
                <li key={lesson.slug} className="min-w-0">
                  <LessonLink
                    track={track.slug}
                    lesson={lesson.slug}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "flex items-start gap-2 rounded-lg px-2 py-1 text-sm transition",
                      active ? "bg-accent-soft font-medium text-fg" : "text-muted hover:bg-surface-2 hover:text-fg",
                    )}
                  >
                    {done ? (
                      <CheckCircle2 size={13} className="mt-0.5 shrink-0 text-ok" />
                    ) : (
                      <Circle size={13} className={cn("mt-0.5 shrink-0", active && "text-accent")} />
                    )}
                    <span className="min-w-0 flex-1">{lesson.title}</span>
                    {lesson.premium && !hasPremium && (
                      <Lock size={11} aria-label="Premium" className="mt-0.5 shrink-0 text-accent" />
                    )}
                  </LessonLink>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}
