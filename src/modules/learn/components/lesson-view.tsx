import { ArrowLeft, ArrowRight, BarChart3, Clock, List, MessageSquare } from "lucide-react";
import Link from "next/link";
import { JsonLd } from "@/components/seo/json-ld";
import { Container } from "@/components/ui/container";
import { publicEnv } from "@/config/env";
import { siteConfig } from "@/config/site";
import { learnCatalog, loadLessonContent } from "@/modules/learn/learn.catalog";
import type { LessonRef, Track, VariantId } from "@/modules/learn/learn.types";
import { lessonComponents } from "./lesson-components";
import { CompleteLesson, LessonNav, VisitTracker } from "./lesson-progress";
import { SignInHint } from "./sign-in-hint";
import { LessonLink, VariantToggle } from "./variant";

/** The lesson page itself. Shared by the free route (static) and the Premium route (checked per request). */
export async function LessonView({ track, lesson, variant }: { track: Track; lesson: LessonRef; variant: VariantId }) {
  const base = publicEnv.siteUrl;
  const url = `${base}/learn/${track.slug}/${variant}/${lesson.slug}`;

  // The language switch only changes the URL on the client (see VariantToggle), so
  // nothing below depends on it: the parts that differ per language read it themselves.
  const Content = await loadLessonContent(track.slug, lesson.slug);
  const { prev, next } = learnCatalog.neighbours(track, lesson.slug);

  return (
    <Container className="py-8 sm:py-12">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@graph": [
            {
              "@type": "LearningResource",
              name: lesson.title,
              description: lesson.summary,
              url,
              inLanguage: "en",
              isAccessibleForFree: true,
              learningResourceType: "lesson",
              timeRequired: `PT${lesson.minutes}M`,
              isPartOf: { "@type": "Course", name: track.title, url: `${base}/learn/${track.slug}` },
              publisher: { "@type": "Organization", name: siteConfig.name, url: base },
            },
            {
              "@type": "BreadcrumbList",
              itemListElement: [
                { "@type": "ListItem", position: 1, name: "Learn", item: `${base}/learn` },
                { "@type": "ListItem", position: 2, name: track.title, item: `${base}/learn/${track.slug}` },
                { "@type": "ListItem", position: 3, name: lesson.title, item: url },
              ],
            },
          ],
        }}
      />
      <VisitTracker track={track.slug} lesson={lesson.slug} />
      <div className="grid grid-cols-[minmax(0,1fr)] gap-10 lg:grid-cols-[240px_minmax(0,1fr)] xl:gap-14">
        <aside className="hidden lg:block">
          <div className="sticky top-24 max-h-[calc(100vh-8rem)] scrollbar-none fade-bottom overflow-y-auto pb-16">
            <Link href={`/learn/${track.slug}`} className="mb-5 inline-flex items-center gap-1.5 text-sm text-muted hover:text-fg">
              <ArrowLeft size={14} /> {track.title}
            </Link>
            <LessonNav track={track} current={lesson.slug} />
            <Link href="/learn/me" className="mt-6 inline-flex items-center gap-1.5 text-sm text-muted hover:text-fg">
              <BarChart3 size={14} /> My progress
            </Link>
          </div>
        </aside>

        <article className="min-w-0 max-w-3xl">
          <details className="group mb-6 rounded-2xl border border-border bg-surface lg:hidden">
            <summary className="flex cursor-pointer list-none items-center gap-2 px-4 py-3 text-sm font-medium">
              <List size={15} /> Lessons in {track.title}
            </summary>
            <div className="border-t border-border px-3 py-4">
              <LessonNav track={track} current={lesson.slug} />
            </div>
          </details>

          <header className="mb-8">
            <p className="label-mono">
              Module {String(lesson.moduleIndex).padStart(2, "0")} · {lesson.module.title}
            </p>
            <h1 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">{lesson.title}</h1>
            <p className="mt-3 text-lg text-muted">{lesson.summary}</p>
            <div className="mt-5 flex flex-wrap items-center gap-4">
              <span className="flex items-center gap-1.5 text-sm text-muted">
                <Clock size={14} /> {lesson.minutes} min
              </span>
              {track.variants.length > 1 && (
                <VariantToggle track={track.slug} lesson={lesson.slug} variants={track.variants} />
              )}
            </div>
          </header>

          <div className="lesson-prose">
            <Content components={lessonComponents({ track: track.slug, lesson: lesson.slug, variants: track.variants })} />
          </div>

          <footer className="mt-14 space-y-6 border-t border-border pt-8">
            <CompleteLesson
              track={track.slug}
              lesson={lesson.slug}
              next={next ? { slug: next.slug, title: next.title } : null}
            />
            <SignInHint />
            <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
              {prev ? (
                <LessonLink track={track.slug} lesson={prev.slug} className="inline-flex items-center gap-1.5 text-muted hover:text-fg">
                  <ArrowLeft size={14} /> {prev.title}
                </LessonLink>
              ) : (
                <span />
              )}
              {next && (
                <LessonLink track={track.slug} lesson={next.slug} className="inline-flex items-center gap-1.5 text-muted hover:text-fg">
                  {next.title} <ArrowRight size={14} />
                </LessonLink>
              )}
            </div>
            <Link
              href={`/community?course=${track.slug}&lesson=${lesson.slug}`}
              className="flex items-center gap-3 rounded-2xl border border-border bg-surface px-5 py-4 text-sm transition hover:border-fg/30"
            >
              <MessageSquare size={18} className="shrink-0 text-accent" />
              <span>
                <span className="font-medium">Stuck or curious?</span>{" "}
                <span className="text-muted">Ask in the community room. Your message starts tagged with this lesson.</span>
              </span>
            </Link>
          </footer>
        </article>
      </div>
    </Container>
  );
}
