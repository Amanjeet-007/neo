import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import type { Project } from "../project.types";
import { KindBadge, KindIcon, StatusBadge } from "./project-badges";

export function ProjectCard({ project, large }: { project: Project; large?: boolean }) {
  return (
    <Link
      href={`/projects/${project.slug}`}
      className="group flex flex-col overflow-hidden rounded-3xl border border-border bg-surface transition hover:-translate-y-0.5 hover:border-fg/25 hover:shadow-[0_20px_40px_-24px_rgba(0,0,0,0.35)]"
    >
      <div
        className={cn(
          "relative overflow-hidden border-b border-border bg-surface-2",
          large ? "aspect-[16/9]" : "aspect-[16/10]",
        )}
      >
        {project.cover_image ? (
          <img
            src={project.cover_image}
            alt=""
            className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="dot-grid grid h-full w-full place-items-center text-muted">
            <KindIcon kind={project.kind} size={36} />
          </div>
        )}
        <div className="absolute left-3 top-3">
          <StatusBadge status={project.status} />
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-3 p-5">
        <div className="flex items-start gap-3">
          {project.logo_image && (
            <img
              src={project.logo_image}
              alt=""
              className="h-10 w-10 shrink-0 rounded-xl border border-border object-cover"
            />
          )}
          <div className="min-w-0 flex-1">
            <h3 className="flex items-center gap-1 text-lg font-semibold tracking-tight">
              <span className="truncate">{project.name}</span>
              <ArrowUpRight
                size={18}
                className="shrink-0 text-muted transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-accent"
              />
            </h3>
            {project.tagline && (
              <p className="mt-0.5 line-clamp-2 text-sm text-muted">{project.tagline}</p>
            )}
          </div>
        </div>
        <div className="mt-auto flex flex-wrap items-center gap-2 pt-1">
          <KindBadge kind={project.kind} />
          {project.tech_stack.slice(0, 3).map((t) => (
            <span key={t} className="font-mono text-[11px] text-muted">
              #{t}
            </span>
          ))}
        </div>
      </div>
    </Link>
  );
}

export function ProjectGrid({ projects }: { projects: Project[] }) {
  return (
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {projects.map((p) => (
        <ProjectCard key={p.id} project={p} />
      ))}
    </div>
  );
}
