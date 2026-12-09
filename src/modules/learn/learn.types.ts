/** A language the learner picks for a track. Concepts are shared; code changes per variant. */
export type VariantId = "python" | "javascript";

export const VARIANTS: Record<VariantId, { id: VariantId; label: string; short: string }> = {
  python: { id: "python", label: "Python", short: "PY" },
  javascript: { id: "javascript", label: "JavaScript", short: "JS" },
};

export function isVariantId(value: string): value is VariantId {
  return value in VARIANTS;
}

export type LessonMeta = {
  slug: string; // unique inside its track, also the MDX file name
  title: string;
  summary: string;
  minutes: number;
  /** false = listed in the syllabus as "coming soon", no MDX file yet */
  ready: boolean;
  /** true = only people with Premium (for now: admins) can open it. Served by /premium, see src/proxy.ts. */
  premium?: boolean;
};

export type ModuleMeta = {
  slug: string;
  title: string;
  summary: string;
  lessons: LessonMeta[];
  /** Mini project that closes the module. `lesson`: the lesson (in `lessons`) that holds it, once written. */
  project?: { title: string; summary: string; lesson?: string };
};

export type TrackStatus = "available" | "coming_soon";

export type Track = {
  slug: string;
  title: string;
  tagline: string;
  description: string;
  category: string;
  level: string;
  status: TrackStatus;
  variants: VariantId[];
  /** What the learner can do at the end of the track */
  outcomes: string[];
  modules: ModuleMeta[];
};

/** A lesson with its place in the track, for navigation. */
export type LessonRef = LessonMeta & {
  module: ModuleMeta;
  moduleIndex: number;
  lessonIndex: number;
};

export type TaskLevel = "easy" | "medium" | "hard";
