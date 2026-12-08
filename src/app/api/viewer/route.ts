import { authService } from "@/modules/auth/auth.service";

/**
 * Tells the header whether to show the Admin link. Asked from the browser, so that
 * pages don't have to check who is signed in while rendering and can be cached.
 * This only controls the link: admin pages and actions check the role themselves.
 */
export async function GET() {
  const viewer = await authService.getViewer();
  return Response.json({ isAdmin: viewer?.isAdmin ?? false }, { headers: { "Cache-Control": "private, no-store" } });
}
