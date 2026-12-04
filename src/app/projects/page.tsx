import type { Metadata } from "next";
import { Container, EmptyState } from "@/components/ui/container";
import { KindFilter } from "@/modules/projects/components/kind-filter";
import { ProjectGrid } from "@/modules/projects/components/project-card";
import { projectService } from "@/modules/projects/project.service";
import { PROJECT_KINDS, type ProjectKind } from "@/modules/projects/project.types";

export const metadata: Metadata = { title: "Projects" };

export default async function ProjectsPage({ searchParams }: PageProps<"/projects">) {
  const { kind: rawKind } = await searchParams;
  const kind = PROJECT_KINDS.includes(rawKind as ProjectKind) ? (rawKind as ProjectKind) : undefined;

  const service = projectService.public();
  const [all, filtered] = await Promise.all([service.list(), kind ? service.list(kind) : null]);
  const kinds = PROJECT_KINDS.filter((k) => all.some((p) => p.kind === k));
  const projects = filtered ?? all;

  return (
    <Container className="py-16">
      <p className="font-pixel text-sm text-accent">index</p>
      <h1 className="mt-2 text-4xl font-semibold tracking-tight">Projects</h1>
      <p className="mt-3 max-w-xl text-muted">
        Web apps, mobile apps and browser extensions — each with a guide on how to use it.
      </p>
      <div className="mt-8 mb-10">
        <KindFilter kinds={kinds} active={kind} />
      </div>
      {projects.length ? (
        <ProjectGrid projects={projects} />
      ) : (
        <EmptyState title="Nothing here yet" />
      )}
    </Container>
  );
}
