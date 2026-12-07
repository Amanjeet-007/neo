import "server-only";
import { cache } from "react";
import { AppError } from "@/lib/action-result";
import { getAdminClient } from "@/lib/supabase/admin";
import { getPublicClient } from "@/lib/supabase/public";
import { ProjectRepository } from "./project.repository";
import { projectInputSchema, type ProjectInput } from "./project.schema";
import type { Project, ProjectKind, ProjectRef } from "./project.types";

export class ProjectService {
  constructor(
    private readonly repo: ProjectRepository,
    /** public scope = RLS-limited reads, admin scope = full access */
    private readonly scope: "public" | "admin",
  ) {}

  private get publishedOnly() {
    return this.scope === "public";
  }

  list(kind?: ProjectKind): Promise<Project[]> {
    return this.repo.list({ publishedOnly: this.publishedOnly, kind });
  }

  featured(limit?: number): Promise<Project[]> {
    return this.repo.listFeatured(limit);
  }

  refs(): Promise<ProjectRef[]> {
    return this.repo.listRefs();
  }

  bySlug(slug: string): Promise<Project | null> {
    return this.repo.findBySlug(slug, this.publishedOnly);
  }

  byId(id: string): Promise<Project | null> {
    return this.repo.findById(id);
  }

  // ── Mutations (admin scope only) ──────────────────────────
  private assertAdminScope() {
    if (this.scope !== "admin") throw new Error("Mutation on public ProjectService");
  }

  async save(input: ProjectInput, id?: string): Promise<Project> {
    this.assertAdminScope();
    const parsed = projectInputSchema.safeParse(input);
    if (!parsed.success) {
      const first = parsed.error.issues[0];
      throw new AppError(`${first.path.join(".") || "form"}: ${first.message}`);
    }
    const data = parsed.data;
    if (await this.repo.slugTaken(data.slug, id)) {
      throw new AppError(`Slug "${data.slug}" is already used by another project.`);
    }
    return id ? this.repo.update(id, data) : this.repo.create(data);
  }

  async setPublished(id: string, is_published: boolean): Promise<Project> {
    this.assertAdminScope();
    return this.repo.update(id, { is_published });
  }

  async remove(id: string): Promise<void> {
    this.assertAdminScope();
    await this.repo.remove(id);
  }
}

/** Factories — the only way pages/actions should get a service. */
export const projectService = {
  public: () => new ProjectService(new ProjectRepository(getPublicClient()), "public"),
  admin: () => new ProjectService(new ProjectRepository(getAdminClient()), "admin"),
};

/** Deduped per request, so generateMetadata and the page share one query. */
export const getPublishedProject = cache((slug: string) => projectService.public().bySlug(slug));
