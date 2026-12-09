import { dsaTrack } from "@/content/learn/dsa/track";
import { mlTrack } from "@/content/learn/ml/track";

/**
 * Which lessons are Premium. Kept apart from learn.catalog on purpose: the proxy imports this,
 * and learn.catalog would pull every lesson file into the proxy bundle.
 */
const PREMIUM = new Set(
  [mlTrack, dsaTrack].flatMap((t) =>
    t.modules.flatMap((m) => m.lessons.filter((l) => l.premium).map((l) => `${t.slug}/${l.slug}`)),
  ),
);

export const isPremiumLesson = (track: string, lesson: string) => PREMIUM.has(`${track}/${lesson}`);
