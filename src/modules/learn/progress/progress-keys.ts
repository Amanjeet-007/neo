import type { VariantId } from "../learn.types";

/** Keys for saved progress. Shared by server and client code. */
export const progressKey = {
  lesson: (track: string, lesson: string) => `${track}/${lesson}`,
  task: (track: string, lesson: string, task: string, variant: VariantId) =>
    `${track}/${lesson}/${task}/${variant}`,
  quiz: (track: string, lesson: string, quiz: string) => `${track}/${lesson}/${quiz}`,
};
