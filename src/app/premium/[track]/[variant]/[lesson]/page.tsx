import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { authService } from "@/modules/auth/auth.service";
import { LessonLocked } from "@/modules/learn/components/lesson-locked";
import { LessonView } from "@/modules/learn/components/lesson-view";
import { canOpenPremium } from "@/modules/learn/learn.access";
import { learnCatalog } from "@/modules/learn/learn.catalog";
import { isVariantId } from "@/modules/learn/learn.types";

/**
 * Premium lessons. src/proxy.ts rewrites /learn/[track]/[variant]/[lesson] to this route for
 * them, so the address people see does not change. The check runs here, on the server, on
 * every request: the lesson text is only sent to people who may read it.
 */
async function resolve(params: PageProps<"/premium/[track]/[variant]/[lesson]">["params"]) {
  const { track: trackSlug, variant, lesson: lessonSlug } = await params;
  const track = learnCatalog.track(trackSlug);
  if (!track || track.status !== "available" || !isVariantId(variant) || !track.variants.includes(variant)) return null;
  const lesson = learnCatalog.lesson(track, lessonSlug);
  if (!lesson?.ready || !lesson.premium) return null;
  return { track, lesson, variant };
}

export async function generateMetadata({ params }: PageProps<"/premium/[track]/[variant]/[lesson]">): Promise<Metadata> {
  const found = await resolve(params);
  return { title: found ? `${found.lesson.title} (Premium)` : "Not found", robots: { index: false, follow: false } };
}

export default async function PremiumLessonPage({ params }: PageProps<"/premium/[track]/[variant]/[lesson]">) {
  const found = await resolve(params);
  if (!found) notFound();
  const { track, lesson, variant } = found;

  const viewer = await authService.getViewer();
  if (!(await canOpenPremium(viewer))) {
    return <LessonLocked track={track} lesson={lesson} variant={variant} signedIn={Boolean(viewer)} />;
  }
  return <LessonView track={track} lesson={lesson} variant={variant} />;
}
