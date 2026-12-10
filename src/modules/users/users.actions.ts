"use server";

import { revalidatePath } from "next/cache";
import { ok, toResult, type ActionResult } from "@/lib/action-result";
import { authService } from "@/modules/auth/auth.service";
import { usersService } from "./users.service";

/** Admin → Users: copies every Clerk account into the database. Safe to run again. */
export async function syncUsersAction(): Promise<ActionResult<{ count: number }>> {
  try {
    const people = await authService.allIdentities(); // checks the caller is an admin
    const count = await usersService().backfill(people);
    revalidatePath("/admin/users");
    return ok({ count });
  } catch (e) {
    return toResult(e);
  }
}
