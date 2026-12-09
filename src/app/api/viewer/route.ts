import { authService } from "@/modules/auth/auth.service";
import { canOpenPremium } from "@/modules/learn/learn.access";

/**
 * Tells the page whether to show the Admin link and the "Get Premium" prompts. Asked from the
 * browser, so that pages don't have to check who is signed in while rendering and can be cached.
 * This only controls what is shown: admin pages, actions and Premium lessons check access themselves.
 */
export async function GET() {
  const viewer = await authService.getViewer();
  return Response.json(
    { isAdmin: viewer?.isAdmin ?? false, hasPremium: await canOpenPremium(viewer) },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}
