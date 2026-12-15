/**
 * What StepStack gives on each plan, for the comparison cards on /stepstack and the list on /stepstack/premium.
 * Keep in step with CONFIG.PRO_FEATURES and FREE_ROADMAP_LIMIT in the extension's config.js.
 * `free`: true = on the free plan too; a string = the free plan's smaller version; false = Premium only.
 * `premium`: the Premium wording when it differs from `label`.
 */
export type StepstackFeature = { label: string; free: boolean | string; premium?: string };

export const STEPSTACK_FEATURES: StepstackFeature[] = [
  { label: "Notes in the side panel, and beside YouTube videos with the video time", free: true },
  { label: "To-do list with due dates and reminders", free: true },
  { label: "Unlimited study roadmaps", free: "Up to 5 study roadmaps" },
  { label: "The full template library: DSA, web dev, GATE, UPSC, JEE and more", free: "Featured templates" },
  { label: "Focus timer, daily streak and badges", free: true },
  { label: "Revision reminders (spaced repetition)", free: true },
  { label: "Print notes or save them as PDF", free: true },
  { label: "Works offline, with no account", free: true },
  { label: "Turn a YouTube playlist into a roadmap", free: false },
  { label: "Notes summary and flashcards from your notes", free: false },
  { label: "Smart reminders that learn when you study", free: false },
  { label: "Focus stats, heatmap and time per roadmap", free: false },
  { label: "Export notes as Markdown", free: false },
  { label: "Sync across browsers with your Neo account", free: false },
  { label: "Web dashboard: your tasks and upcoming topics on any device, installable as an app", free: false },
];

/** Only what Premium adds, for short lists. */
export const PREMIUM_ONLY = STEPSTACK_FEATURES.filter((f) => f.free !== true).map((f) => f.premium ?? f.label);

/**
 * True for the StepStack entry under /projects (matched by slug or name, e.g. "step-stack" / "Step Stack"):
 * its plans live on /stepstack, not in the generic project plans.
 */
export const isStepstackProject = (p: { slug: string; name: string }) =>
  [p.slug, p.name].some((v) => v.toLowerCase().replace(/[^a-z]/g, "") === "stepstack");

/** Where a project's "Plans" links go. */
export const projectPlansHref = (p: { slug: string; name: string }) =>
  isStepstackProject(p) ? "/stepstack" : `/projects/${p.slug}/plans`;

/** The extension's Chrome Web Store page (same as SHARE_URL in the extension's config.js). */
export const STEPSTACK_STORE_URL = "https://chromewebstore.google.com/detail/nnohnndmiffihoejcnmiemdlkjfiibbm";
