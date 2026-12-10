import { after } from "next/server";
import { authService } from "@/modules/auth/auth.service";
import { canOpenPremium } from "@/modules/learn/learn.access";
import { usersService } from "@/modules/users/users.service";

/**
 * Tells the page whether to show the Admin link and the "Get Premium" prompts. Asked from the
 * browser, so that pages don't have to check who is signed in while rendering and can be cached.
 * This only controls what is shown: admin pages, actions and Premium lessons check access themselves.
 */
export async function GET() {
  const viewer = await authService.getViewer();
  // Keep the admin Users tab up to date: remember who is here, after the answer is sent.
  const person = viewer ? await authService.currentIdentity() : null;
  if (person) {
    after(() =>
      usersService()
        .remember(person)
        .catch((e) => console.error("[users] could not save this person", e)),
    );
  }
  return Response.json(
    { isAdmin: viewer?.isAdmin ?? false, hasPremium: await canOpenPremium(viewer) },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}
