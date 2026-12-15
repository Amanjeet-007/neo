import type { MetadataRoute } from "next";
import { publicEnv } from "@/config/env";
import { legalLinks } from "@/config/legal";
import { learnCatalog } from "@/modules/learn/learn.catalog";
import { projectService } from "@/modules/projects/project.service";

// Rebuilt at most once an hour, so newly published projects appear.
export const revalidate = 3600;

/** /sitemap.xml: every public page, for search engines. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const page = (path: string) => ({ url: new URL(path, publicEnv.siteUrl).toString() });
  // A database problem must not take the lesson pages out of the sitemap.
  const projects = await projectService.public().list().catch(() => []);
  const tracks = learnCatalog.tracks().filter((t) => t.status === "available");

  return [
    ...["/", "/learn", "/projects", "/community", ...legalLinks.map((l) => l.href), "/policy/stepstack", "/stepstack"].map(page),
    ...tracks.map((t) => page(`/learn/${t.slug}`)),
    ...learnCatalog.lessonParams().map((p) => page(`/learn/${p.track}/${p.variant}/${p.lesson}`)),
    ...projects.map((p) => page(`/projects/${p.slug}`)),
  ];
}
