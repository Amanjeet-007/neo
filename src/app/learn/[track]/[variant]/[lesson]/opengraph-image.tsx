import { notFound } from "next/navigation";
import { shareImage, SHARE_IMAGE_SIZE } from "@/lib/share-image";
import { learnCatalog } from "@/modules/learn/learn.catalog";
import { VARIANTS, type VariantId } from "@/modules/learn/learn.types";

export const alt = "Lesson preview";
export const size = SHARE_IMAGE_SIZE;
export const contentType = "image/png";

export default async function Image({ params }: { params: Promise<{ track: string; variant: string; lesson: string }> }) {
  const { track: trackSlug, variant, lesson: lessonSlug } = await params;
  const track = learnCatalog.track(trackSlug);
  const lesson = track && learnCatalog.lesson(track, lessonSlug);
  if (!track || !lesson || !(variant in VARIANTS)) notFound();

  return shareImage({
    eyebrow: track.title,
    title: lesson.title,
    footer: `Free lesson in ${VARIANTS[variant as VariantId].label} · ${lesson.minutes} min`,
  });
}
