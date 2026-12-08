import "server-only";
import { AppError } from "@/lib/action-result";
import { getAdminClient } from "@/lib/supabase/admin";
import {
  EMPTY_PROGRESS,
  LIMITS,
  mergeProgress,
  parseProgress,
  stableStringify,
  type LearnProgress,
} from "./progress-model";
import { LearnProgressRepository } from "./progress.repository";

export class LearnProgressService {
  constructor(private readonly repo: LearnProgressRepository) {}

  /**
   * Merges the browser's copy into the account's copy and returns the result.
   * `local` is null when the browser has nothing to add (e.g. it holds another account's data).
   */
  async sync(userId: string, local: unknown): Promise<LearnProgress> {
    let incoming = EMPTY_PROGRESS;
    if (local !== null) {
      const parsed = parseProgress(local);
      if (!parsed) throw new AppError("Your progress data could not be read.");
      incoming = parsed;
    }

    const storedRaw = await this.repo.get(userId);
    const stored = storedRaw === null ? EMPTY_PROGRESS : parseProgress(storedRaw);
    if (stored === null) {
      // Never overwrite a document we cannot read: it would lose the learner's work.
      throw new Error(`[learn] stored progress for ${userId} failed validation`);
    }

    const merged = mergeProgress(stored, incoming);
    const json = stableStringify(merged);
    if (json.length > LIMITS.bytes) throw new AppError("Your saved progress is too large to sync.");
    if (storedRaw === null || json !== stableStringify(stored)) await this.repo.save(userId, merged);
    return merged;
  }
}

export const learnProgressService = () => new LearnProgressService(new LearnProgressRepository(getAdminClient()));
