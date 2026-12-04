import { ExternalLink, Pencil, Plus, Star } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { ButtonLink, buttonClass } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/container";
import { AdminProjectActions } from "@/modules/projects/components/admin-project-actions";
import { KindBadge, KindIcon, StatusBadge } from "@/modules/projects/components/project-badges";
import { projectService } from "@/modules/projects/project.service";

export const metadata: Metadata = { title: "Admin" };

export default async function AdminPage() {
  const projects = await projectService.admin().list();
  const published = projects.filter((p) => p.is_published).length;

  return (
    <>
      <div className="mt-2 mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Projects</h1>
          <p className="mt-1 text-sm text-muted">
            {projects.length} total · {published} published · moderate chat directly in{" "}
            <Link href="/community" className="underline">Community</Link>
          </p>
        </div>
        <ButtonLink href="/admin/projects/new">
          <Plus size={16} /> New project
        </ButtonLink>
      </div>

      {projects.length === 0 ? (
        <EmptyState title="No projects yet">Create your first project to show it on the site.</EmptyState>
      ) : (
        <ul className="divide-y divide-border overflow-hidden rounded-3xl border border-border bg-surface">
          {projects.map((p) => (
            <li key={p.id} className="flex flex-wrap items-center gap-4 p-4">
              <div className="grid h-12 w-12 shrink-0 place-items-center overflow-hidden rounded-xl border border-border bg-surface-2 text-muted">
                {p.logo_image || p.cover_image ? (
                  <img src={(p.logo_image || p.cover_image)!} alt="" className="h-full w-full object-cover" />
                ) : (
                  <KindIcon kind={p.kind} size={20} />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-2 font-medium">
                  {p.name}
                  {p.is_featured && <Star size={13} className="fill-accent text-accent" />}
                  {!p.is_published && (
                    <span className="rounded-full bg-surface-2 px-2 py-0.5 text-[11px] text-muted">draft</span>
                  )}
                </p>
                <p className="font-mono text-xs text-muted">@{p.slug}</p>
              </div>
              <div className="hidden items-center gap-2 md:flex">
                <KindBadge kind={p.kind} />
                <StatusBadge status={p.status} />
              </div>
              <div className="flex items-center gap-1">
                {p.is_published && (
                  <Link href={`/projects/${p.slug}`} className={buttonClass("ghost", "icon")} title="View">
                    <ExternalLink size={15} />
                  </Link>
                )}
                <Link href={`/admin/projects/${p.id}`} className={buttonClass("ghost", "icon")} title="Edit">
                  <Pencil size={15} />
                </Link>
                <AdminProjectActions id={p.id} name={p.name} published={p.is_published} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
