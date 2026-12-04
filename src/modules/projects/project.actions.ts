"use server";

import { revalidatePath } from "next/cache";
import { ok, toResult, type ActionResult } from "@/lib/action-result";
import { authService } from "@/modules/auth/auth.service";
import type { ProjectInput } from "./project.schema";
import { projectService } from "./project.service";

function revalidateProjectPages(slug?: string) {
  revalidatePath("/");
  revalidatePath("/projects");
  revalidatePath("/admin");
  if (slug) revalidatePath(`/projects/${slug}`);
}

export async function saveProjectAction(
  input: ProjectInput,
  id?: string,
): Promise<ActionResult<{ id: string; slug: string }>> {
  try {
    await authService.requireAdmin();
    const project = await projectService.admin().save(input, id);
    revalidateProjectPages(project.slug);
    return ok({ id: project.id, slug: project.slug });
  } catch (e) {
    return toResult(e);
  }
}

export async function togglePublishAction(
  id: string,
  published: boolean,
): Promise<ActionResult<null>> {
  try {
    await authService.requireAdmin();
    const project = await projectService.admin().setPublished(id, published);
    revalidateProjectPages(project.slug);
    return ok(null);
  } catch (e) {
    return toResult(e);
  }
}

export async function deleteProjectAction(id: string): Promise<ActionResult<null>> {
  try {
    await authService.requireAdmin();
    await projectService.admin().remove(id);
    revalidateProjectPages();
    return ok(null);
  } catch (e) {
    return toResult(e);
  }
}
