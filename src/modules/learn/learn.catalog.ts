import type { MDXContent } from "mdx/types";
import { dsaTrack } from "@/content/learn/dsa/track";
import { mlTrack } from "@/content/learn/ml/track";
import { sqlTrack } from "@/content/learn/sql/track";
import type { LessonRef, Track, VariantId } from "./learn.types";

/**
 * Course content lives in files (src/content/learn), not in Supabase:
 * it is versioned in git and rendered on the server.
 * To add a track: create src/content/learn/<slug>/track.ts and list it here.
 */
const TRACKS: Track[] = [mlTrack, dsaTrack, sqlTrack];

export const learnCatalog = {
  tracks(): Track[] {
    return TRACKS;
  },

  track(slug: string): Track | null {
    return TRACKS.find((t) => t.slug === slug) ?? null;
  },

  /** Every lesson of a track in order, with its module. */
  lessons(track: Track): LessonRef[] {
    return track.modules.flatMap((module, moduleIndex) =>
      module.lessons.map((lesson, lessonIndex) => ({ ...lesson, module, moduleIndex, lessonIndex })),
    );
  },

  readyLessons(track: Track): LessonRef[] {
    return this.lessons(track).filter((l) => l.ready);
  },

  lesson(track: Track, slug: string): LessonRef | null {
    return this.lessons(track).find((l) => l.slug === slug) ?? null;
  },

  /** Previous / next lesson that can be opened. */
  neighbours(track: Track, slug: string): { prev: LessonRef | null; next: LessonRef | null } {
    const ready = this.readyLessons(track);
    const i = ready.findIndex((l) => l.slug === slug);
    return { prev: ready[i - 1] ?? null, next: ready[i + 1] ?? null };
  },

  stats(track: Track) {
    const all = this.lessons(track);
    return {
      modules: track.modules.length,
      lessons: all.length,
      ready: all.filter((l) => l.ready).length,
      minutes: all.filter((l) => l.ready).reduce((sum, l) => sum + l.minutes, 0),
    };
  },

  /**
   * Route params for every free lesson page that exists. Premium lessons are left out:
   * they are served on request by /premium (see src/proxy.ts), and kept out of the sitemap.
   */
  lessonParams(): { track: string; variant: VariantId; lesson: string }[] {
    return TRACKS.filter((t) => t.status === "available").flatMap((track) =>
      track.variants.flatMap((variant) =>
        this.readyLessons(track)
          .filter((l) => !l.premium)
          .map((l) => ({ track: track.slug, variant, lesson: l.slug })),
      ),
    );
  },
};

/** Loads the compiled MDX for a lesson. File: src/content/learn/<track>/lessons/<lesson>.mdx */
export async function loadLessonContent(trackSlug: string, lessonSlug: string) {
  const mod = await import(`@/content/learn/${trackSlug}/lessons/${lessonSlug}.mdx`);
  return mod.default as MDXContent;
}
