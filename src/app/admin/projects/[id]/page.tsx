import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProjectForm } from "@/modules/projects/components/project-form";
import { projectService } from "@/modules/projects/project.service";

export const metadata: Metadata = { title: "Edit project" };

export default async function EditProjectPage({ params }: PageProps<"/admin/projects/[id]">) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const project = await projectService.admin().byId(id);
  if (!project) notFound();

  return (
    <>
      <h1 className="mt-2 mb-8 text-3xl font-semibold tracking-tight">Edit {project.name}</h1>
      <ProjectForm project={project} />
    </>
  );
}
