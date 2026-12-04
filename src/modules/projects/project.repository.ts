import { BaseRepository } from "@/modules/core/base.repository";
import type { ProjectData } from "./project.schema";
import type { Project, ProjectKind, ProjectRef } from "./project.types";

const TABLE = "projects";

export class ProjectRepository extends BaseRepository {
  async list(opts: { publishedOnly: boolean; kind?: ProjectKind }): Promise<Project[]> {
    let q = this.db
      .from(TABLE)
      .select("*")
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: false });
    if (opts.publishedOnly) q = q.eq("is_published", true);
    if (opts.kind) q = q.eq("kind", opts.kind);
    return this.unwrap(await q);
  }

  async listFeatured(limit = 3): Promise<Project[]> {
    return this.unwrap(
      await this.db
        .from(TABLE)
        .select("*")
        .eq("is_published", true)
        .eq("is_featured", true)
        .order("sort_order", { ascending: true })
        .limit(limit),
    );
  }

  async listRefs(): Promise<ProjectRef[]> {
    return this.unwrap(
      await this.db
        .from(TABLE)
        .select("id, slug, name, logo_image, kind")
        .eq("is_published", true)
        .order("name", { ascending: true }),
    );
  }

  async findBySlug(slug: string, publishedOnly: boolean): Promise<Project | null> {
    let q = this.db.from(TABLE).select("*").eq("slug", slug);
    if (publishedOnly) q = q.eq("is_published", true);
    return this.unwrapMaybe(await q.maybeSingle());
  }

  async findById(id: string): Promise<Project | null> {
    return this.unwrapMaybe(await this.db.from(TABLE).select("*").eq("id", id).maybeSingle());
  }

  async slugTaken(slug: string, exceptId?: string): Promise<boolean> {
    let q = this.db.from(TABLE).select("id").eq("slug", slug);
    if (exceptId) q = q.neq("id", exceptId);
    const rows = this.unwrap(await q);
    return rows.length > 0;
  }

  async create(data: ProjectData): Promise<Project> {
    return this.unwrap(await this.db.from(TABLE).insert(data).select("*").single());
  }

  async update(id: string, data: Partial<ProjectData>): Promise<Project> {
    return this.unwrap(
      await this.db.from(TABLE).update(data).eq("id", id).select("*").single(),
    );
  }

  async remove(id: string): Promise<void> {
    this.unwrap(await this.db.from(TABLE).delete().eq("id", id));
  }
}
