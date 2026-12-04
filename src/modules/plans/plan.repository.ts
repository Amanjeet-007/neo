import { BaseRepository } from "@/modules/core/base.repository";
import type { ProjectPlan } from "./plan.types";

export class PlanRepository extends BaseRepository {
  async listActiveByProject(projectId: string): Promise<ProjectPlan[]> {
    return this.unwrap(
      await this.db
        .from("project_plans")
        .select("*")
        .eq("project_id", projectId)
        .eq("is_active", true)
        .order("sort_order", { ascending: true }),
    );
  }
}
