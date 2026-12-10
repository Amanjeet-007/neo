import { errorResponse, json, preflight, TOKEN_HEADER } from "@/modules/stepstack/stepstack.http";
import { stepstackService } from "@/modules/stepstack/stepstack.service";

/** POST with the X-StepStack-Token header: "Sign out" in the extension. That token stops working. */
export async function POST(req: Request) {
  try {
    const service = stepstackService();
    const token = await service.authenticate(req.headers.get(TOKEN_HEADER));
    // Already unknown or revoked: the browser is signed out either way.
    if (token) await service.revoke(token);
    return json({ ok: true });
  } catch (e) {
    return errorResponse(e);
  }
}

export function OPTIONS() {
  return preflight();
}
