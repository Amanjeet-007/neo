import "server-only";
import { getPublicClient } from "@/lib/supabase/public";
import { PlanRepository } from "./plan.repository";
import type { ProjectPlan } from "./plan.types";

/**
 * Plans are read-only for now. When Pro launches, add:
 *  - checkout(planId, viewer) → Razorpay order
 *  - a `plan_subscriptions` table + webhook handler
 *  - hasAccess(userId, projectId)
 * without touching projects/chat modules.
 */
export class PlanService {
  constructor(private readonly repo: PlanRepository) {}

  forProject(projectId: string): Promise<ProjectPlan[]> {
    return this.repo.listActiveByProject(projectId);
  }
}

export const planService = {
  public: () => new PlanService(new PlanRepository(getPublicClient())),
};
