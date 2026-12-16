import "server-only";
import { z } from "zod";
import { AppError } from "@/lib/action-result";
import { getAdminClient } from "@/lib/supabase/admin";
import { BaseRepository } from "@/modules/core/base.repository";
import { UNINSTALL_REASONS, type UninstallFeedback } from "./stepstack.feedback.types";

class FeedbackRepository extends BaseRepository {
  async add(row: Omit<UninstallFeedback, "id" | "created_at">): Promise<void> {
    this.unwrapMaybe(await this.db.from("stepstack_feedback").insert(row));
  }

  async latest(limit: number): Promise<UninstallFeedback[]> {
    return this.unwrap(
      await this.db.from("stepstack_feedback").select("*").order("created_at", { ascending: false }).limit(limit),
    ) as UninstallFeedback[];
  }
}

const reasonSchema = z.enum(Object.keys(UNINSTALL_REASONS) as [keyof typeof UNINSTALL_REASONS]);
const commentSchema = z.string().trim().max(1000).catch("");
// The version comes from the address bar: keep it only if it looks like one.
const versionSchema = z.string().regex(/^\d{1,4}(\.\d{1,4}){0,3}$/).nullable().catch(null);

export class FeedbackService {
  constructor(private readonly repo: FeedbackRepository) {}

  async send(reason: unknown, comment: unknown, version: unknown): Promise<void> {
    const parsed = reasonSchema.safeParse(reason);
    if (!parsed.success) throw new AppError("Please choose a reason.");
    await this.repo.add({
      reason: parsed.data,
      comment: commentSchema.parse(comment),
      extension_version: versionSchema.parse(version),
    });
  }

  latest(limit = 50): Promise<UninstallFeedback[]> {
    return this.repo.latest(limit);
  }
}

export const feedbackService = () => new FeedbackService(new FeedbackRepository(getAdminClient()));
