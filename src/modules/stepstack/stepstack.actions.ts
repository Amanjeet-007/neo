"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { ok, toResult, type ActionResult } from "@/lib/action-result";
import { authService } from "@/modules/auth/auth.service";
import { usersService } from "@/modules/users/users.service";
import type { RoadmapChange } from "./stepstack.roadmap";
import { stepstackService, type TaskChange } from "./stepstack.service";

const fields = (form: FormData) => ({
  redirect_uri: String(form.get("redirect_uri") ?? ""),
  state: String(form.get("state") ?? ""),
  code_challenge: String(form.get("code_challenge") ?? ""),
  code_challenge_method: "S256",
});

/** The connect page's "Connect" button: hands a one-time code back to the extension. */
export async function approveConnectAction(form: FormData): Promise<void> {
  const service = stepstackService();
  const request = service.parseConnectRequest(fields(form));
  if ("error" in request) throw new Error(request.error);
  const viewer = await authService.requireUser();
  // The extension shows the person's name and email, read from the Users table: make sure they are there.
  const person = await authService.currentIdentity();
  if (person) await usersService().remember(person);
  const url = await service.approve(viewer.id, request);
  // An invite code, typed on the connect page or remembered from the friend's link (a cookie). It only counts the first time.
  const jar = await cookies();
  const code = String(form.get("ref") ?? "").trim() || jar.get("ss_ref")?.value;
  await service.redeemReferral(viewer.id, code);
  if (jar.has("ss_ref")) jar.delete("ss_ref");
  redirect(url);
}

/** The connect page's "Cancel" button: tells the extension the person said no. */
export async function denyConnectAction(form: FormData): Promise<void> {
  const service = stepstackService();
  const request = service.parseConnectRequest(fields(form));
  if ("error" in request) throw new Error(request.error);
  redirect(service.denyUrl(request));
}

/** Admin → StepStack: turns the extension's free limits on or off. Extensions pick it up within a day. */
export async function setStepstackFreemiumAction(on: boolean): Promise<ActionResult<null>> {
  try {
    await authService.requireAdmin();
    await stepstackService().setFreemium(on === true);
    revalidatePath("/admin/stepstack");
    return ok(null);
  } catch (e) {
    return toResult(e);
  }
}

/** Profile → StepStack: signs every browser out of StepStack. */
export async function disconnectStepstackAction(): Promise<ActionResult<null>> {
  try {
    const userId = await authService.requireUserId();
    await stepstackService().disconnectAll(userId);
    revalidatePath("/profile");
    return ok(null);
  } catch (e) {
    return toResult(e);
  }
}

/** Dashboard: add, tick, edit or delete a task. StepStack picks it up at its next sync. */
export async function changeStepstackTaskAction(change: TaskChange): Promise<ActionResult<null>> {
  try {
    const userId = await authService.requireUserId();
    await stepstackService().changeTask(userId, change);
    revalidatePath("/stepstack/dashboard");
    return ok(null);
  } catch (e) {
    return toResult(e);
  }
}

/** Roadmap page: change a step's status, tick a subtopic or save a step's notes. StepStack picks it up at its next sync. */
export async function changeStepstackRoadmapAction(roadmapId: string, change: RoadmapChange): Promise<ActionResult<null>> {
  try {
    const userId = await authService.requireUserId();
    await stepstackService().changeRoadmap(userId, String(roadmapId).slice(0, 100), change);
    revalidatePath("/stepstack/dashboard");
    return ok(null);
  } catch (e) {
    return toResult(e);
  }
}
