import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { pageSeo } from "@/config/seo";
import { LessonView } from "@/modules/learn/components/lesson-view";
import { learnCatalog } from "@/modules/learn/learn.catalog";
import { isVariantId, VARIANTS } from "@/modules/learn/learn.types";

export function generateStaticParams() {
  return learnCatalog.lessonParams();
}

export const dynamicParams = false;

async function resolve(params: PageProps<"/learn/[track]/[variant]/[lesson]">["params"]) {
  const { track: trackSlug, variant, lesson: lessonSlug } = await params;
  const track = learnCatalog.track(trackSlug);
  if (!track || track.status !== "available" || !isVariantId(variant) || !track.variants.includes(variant)) return null;
  const lesson = learnCatalog.lesson(track, lessonSlug);
  // Premium lessons are served by /premium (src/proxy.ts), never from this static route.
  if (!lesson?.ready || lesson.premium) return null;
  return { track, lesson, variant };
}

export async function generateMetadata({ params }: PageProps<"/learn/[track]/[variant]/[lesson]">): Promise<Metadata> {
  const found = await resolve(params);
  if (!found) return { title: "Not found" };
  const { track, lesson, variant } = found;
  return pageSeo({
    title: `${lesson.title} in ${VARIANTS[variant].label} · ${track.title}`,
    description: lesson.summary,
    path: `/learn/${track.slug}/${variant}/${lesson.slug}`,
    type: "article",
  });
}

export default async function LessonPage({ params }: PageProps<"/learn/[track]/[variant]/[lesson]">) {
  const found = await resolve(params);
  if (!found) notFound();
  return <LessonView {...found} />;
}
