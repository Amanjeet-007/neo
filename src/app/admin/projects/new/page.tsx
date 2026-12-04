import type { Metadata } from "next";
import { ProjectForm } from "@/modules/projects/components/project-form";

export const metadata: Metadata = { title: "New project" };

export default function NewProjectPage() {
  return (
    <>
      <h1 className="mt-2 mb-8 text-3xl font-semibold tracking-tight">New project</h1>
      <ProjectForm />
    </>
  );
}
