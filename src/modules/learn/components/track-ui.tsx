"use client";

import { ArrowRight, CheckCircle2, Circle, Hammer, Lock } from "lucide-react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { VARIANTS, type Track, type VariantId } from "../learn.types";
import { isLessonDone, lastLesson, preferredVariant, type LearnProgress } from "../progress/progress-model";
import { learnProgress, useHydrated, useLearnProgress } from "../progress/progress-store";
import { usePremiumAccess } from "./use-premium-access";

function readySlugs(track: Track) {
  return track.modules.flatMap((m) => m.lessons.filter((l) => l.ready).map((l) => l.slug));
}

function doneCount(track: Track, progress: LearnProgress) {
  return readySlugs(track).filter((slug) => isLessonDone(progress, track.slug, slug)).length;
}

/** The learner's language for a track: saved choice, else the track's first language. */
function useVariant(track: Track): VariantId {
  const hydrated = useHydrated();
  const saved = preferredVariant(useLearnProgress(), track.slug);
  return hydrated && saved && track.variants.includes(saved) ? saved : track.variants[0];
}

export function TrackProgressBar({ track, className }: { track: Track; className?: string }) {
  const hydrated = useHydrated();
  const progress = useLearnProgress();
  const total = readySlugs(track).length;
  const done = hydrated ? doneCount(track, progress) : 0;
  if (!hydrated || done === 0 || total === 0) return null;
  const pct = Math.round((done / total) * 100);
  return (
    <div className={className}>
      <div className="flex justify-between text-xs text-muted">
        <span>
          {done}/{total} lessons
        </span>
        <span>{pct}%</span>
      </div>
      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-surface-2">
        <div className="h-full rounded-full bg-accent" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

/** Pick a language and start, or continue where you left off. */
export function TrackStart({ track }: { track: Track }) {
  const hydrated = useHydrated();
  const progress = useLearnProgress();
  const variant = useVariant(track);
  const first = readySlugs(track)[0];
  const last = hydrated ? lastLesson(progress, track.slug) : undefined;
  const lastTitle = last && track.modules.flatMap((m) => m.lessons).find((l) => l.slug === last && l.ready)?.title;

  if (!first) return null;

  return (
    <div className="space-y-4">
      {track.variants.length > 1 && (
        <div>
          <p className="label-mono mb-2">Learn with</p>
          <div className="inline-flex rounded-full border border-border bg-surface p-1" role="radiogroup" aria-label="Language">
            {track.variants.map((v) => (
              <button
                key={v}
                type="button"
                role="radio"
                aria-checked={v === variant}
                onClick={() => learnProgress.setVariant(track.slug, v)}
                className={cn(
                  "rounded-full px-4 py-1.5 text-sm font-medium transition",
                  v === variant ? "bg-fg text-bg" : "text-muted hover:text-fg",
                )}
              >
                {VARIANTS[v].label}
              </button>
            ))}
          </div>
          <p className="mt-2 text-xs text-muted">Same ideas, different code. You can switch any time.</p>
        </div>
      )}
      <div className="flex flex-col items-stretch gap-3 sm:flex-row sm:flex-wrap sm:items-center">
        {last && lastTitle ? (
          <>
            <ButtonLink href={`/learn/${track.slug}/${variant}/${last}`} size="lg" className="max-w-full">
              <span className="min-w-0 truncate">Continue: {lastTitle}</span>
              <ArrowRight size={18} className="shrink-0" />
            </ButtonLink>
            <ButtonLink href={`/learn/${track.slug}/${variant}/${first}`} size="lg" variant="secondary">
              Start from the beginning
            </ButtonLink>
          </>
        ) : (
          <ButtonLink href={`/learn/${track.slug}/${variant}/${first}`} size="lg">
            Start in {VARIANTS[variant].label} <ArrowRight size={18} />
          </ButtonLink>
        )}
        {last && lastTitle && (
          <ButtonLink href="/learn/me" size="lg" variant="ghost">
            My progress
          </ButtonLink>
        )}
      </div>
    </div>
  );
}

export function Syllabus({ track }: { track: Track }) {
  const hydrated = useHydrated();
  const progress = useLearnProgress();
  const variant = useVariant(track);
  const hasPremium = usePremiumAccess();
  const open = track.status === "available";

  return (
    <ol className="space-y-4">
      {track.modules.map((module, mi) => {
        const ready = module.lessons.filter((l) => l.ready);
        const projectLesson = module.lessons.find((l) => l.slug === module.project?.lesson);
        const projectOpen = open && projectLesson?.ready;
        const projectDone = projectOpen && hydrated && isLessonDone(progress, track.slug, projectLesson.slug);
        const done = ready.filter((l) => hydrated && isLessonDone(progress, track.slug, l.slug)).length;
        return (
          <li key={module.slug} className="overflow-hidden rounded-3xl border border-border bg-surface p-5 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="font-pixel text-sm text-accent">{String(mi).padStart(2, "0")}</p>
                <h3 className="mt-1 text-lg font-semibold tracking-tight">{module.title}</h3>
                <p className="mt-1 text-sm text-muted">{module.summary}</p>
              </div>
              {ready.length > 0 && hydrated && done > 0 && (
                <span className="shrink-0 text-xs text-muted">
                  {done}/{ready.length} done
                </span>
              )}
            </div>
            <ul className="mt-4 grid gap-1 sm:grid-cols-2">
              {module.lessons.filter((l) => l.slug !== module.project?.lesson).map((lesson) => {
                const isDone = hydrated && isLessonDone(progress, track.slug, lesson.slug);
                if (!lesson.ready || !open) {
                  return (
                    <li key={lesson.slug} className="min-w-0 flex items-start gap-2 rounded-xl px-3 py-2 text-sm text-muted/70">
                      <Lock size={13} className="mt-0.5 shrink-0" />
                      <span className="min-w-0 flex-1">{lesson.title}</span>
                      <span className="ml-3 shrink-0 text-[11px] uppercase tracking-wider">Soon</span>
                    </li>
                  );
                }
                return (
                  <li key={lesson.slug} className="min-w-0">
                    <Link
                      href={`/learn/${track.slug}/${variant}/${lesson.slug}`}
                      className="flex items-start gap-2 rounded-xl px-3 py-2 text-sm transition hover:bg-surface-2"
                    >
                      {isDone ? (
                        <CheckCircle2 size={14} className="mt-0.5 shrink-0 text-ok" />
                      ) : (
                        <Circle size={14} className="mt-0.5 shrink-0 text-muted" />
                      )}
                      <span className="min-w-0 flex-1">{lesson.title}</span>
                      <span className="ml-3 shrink-0 text-xs text-muted">{lesson.minutes} min</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
            {module.project && projectOpen && projectLesson ? (
              <Link
                href={`/learn/${track.slug}/${variant}/${projectLesson.slug}`}
                className="mt-3 flex items-start gap-3 rounded-2xl border border-accent/40 bg-accent-soft/30 px-4 py-3 text-sm transition hover:border-accent"
              >
                {projectDone ? (
                  <CheckCircle2 size={15} className="mt-0.5 shrink-0 text-ok" />
                ) : (
                  <Hammer size={15} className="mt-0.5 shrink-0 text-accent" />
                )}
                <div>
                  <span className="font-medium">Project: {module.project.title}</span>
                  <span className="text-muted"> · {module.project.summary}</span>
                </div>
                {projectLesson.premium && !hasPremium ? (
                  <Badge tone="accent" className="ml-auto shrink-0">
                    <Lock size={10} /> Get Premium
                  </Badge>
                ) : (
                  <span className="ml-auto shrink-0 text-xs text-muted">{projectLesson.minutes} min</span>
                )}
              </Link>
            ) : module.project ? (
              <div className="mt-3 flex items-start gap-3 rounded-2xl border border-dashed border-border px-4 py-3 text-sm">
                <Hammer size={15} className="mt-0.5 shrink-0 text-accent" />
                <div>
                  <span className="font-medium">Project: {module.project.title}</span>
                  <span className="text-muted"> · {module.project.summary}</span>
                </div>
                <span className="ml-auto shrink-0 text-[11px] uppercase tracking-wider text-muted">Soon</span>
              </div>
            ) : null}
          </li>
        );
      })}
    </ol>
  );
}
