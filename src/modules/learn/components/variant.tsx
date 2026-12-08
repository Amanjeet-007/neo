"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Fragment, useEffect, type MouseEvent, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { isVariantId, VARIANTS, type VariantId } from "../learn.types";

/**
 * The lesson's language lives in the URL: /learn/[track]/[variant]/[lesson].
 *
 * Switching language only rewrites the URL (history.replaceState, which Next.js
 * syncs into usePathname). The server-rendered lesson stays on the page, and
 * only the components below — the ones that differ per language — re-render.
 */
export function useVariant(): VariantId {
  const segment = usePathname().split("/")[3];
  return isVariantId(segment) ? segment : "python";
}

/**
 * Shows the node for the current language. Both are in the page already, so
 * switching needs no request. The key remounts the content on a switch, so an
 * editor or task never keeps the other language's code or state.
 */
export function ForVariant(nodes: Partial<Record<VariantId, ReactNode>>) {
  const variant = useVariant();
  return <Fragment key={variant}>{nodes[variant] ?? null}</Fragment>;
}

/** "Python" or "JavaScript", following the switch. */
export function LangLabel() {
  return <>{VARIANTS[useVariant()].label}</>;
}

export const lessonHref = (track: string, variant: VariantId, lesson: string) => `/learn/${track}/${variant}/${lesson}`;

/** A link to another lesson, in the language the learner is using now. */
export function LessonLink({
  track,
  lesson,
  className,
  children,
  ...rest
}: {
  track: string;
  lesson: string;
  className?: string;
  children: ReactNode;
  onClick?: () => void;
  "aria-current"?: "page";
}) {
  return (
    <Link href={lessonHref(track, useVariant(), lesson)} className={className} {...rest}>
      {children}
    </Link>
  );
}

/** Python / JavaScript switch. Plain links still work without JavaScript or in a new tab. */
export function VariantToggle({ track, lesson, variants }: { track: string; lesson: string; variants: VariantId[] }) {
  const current = useVariant();

  function choose(event: MouseEvent<HTMLAnchorElement>, next: VariantId) {
    // Let the browser handle "open in new tab" and similar.
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (next === current) return;
    window.history.replaceState(null, "", lessonHref(track, next, lesson) + window.location.hash);
  }

  // Keep the tab title, "Lesson (Python) · Track", in step with the switch.
  useEffect(() => {
    let title = document.title;
    for (const v of variants) title = title.replace(`(${VARIANTS[v].label})`, `(${VARIANTS[current].label})`);
    document.title = title;
  }, [current, variants]);

  return (
    <div className="inline-flex rounded-full border border-border bg-surface p-0.5 text-xs" role="group" aria-label="Language">
      {variants.map((v) => (
        <a
          key={v}
          href={lessonHref(track, v, lesson)}
          onClick={(e) => choose(e, v)}
          aria-current={v === current ? "true" : undefined}
          className={cn(
            "rounded-full px-3 py-1 font-medium transition",
            v === current ? "bg-fg text-bg" : "text-muted hover:text-fg",
          )}
        >
          {VARIANTS[v].label}
        </a>
      ))}
    </div>
  );
}
