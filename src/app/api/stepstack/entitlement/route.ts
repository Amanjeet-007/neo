import { errorResponse, json, preflight, readJson, TOKEN_HEADER, unauthorized } from "@/modules/stepstack/stepstack.http";
import { stepstackService } from "@/modules/stepstack/stepstack.service";

/**
 * The extension's weekly check, with its token in the X-StepStack-Token header.
 * GET: just the answer. POST { version?, stats? }: the same, and records the extension version
 * and a few usage numbers for the admin StepStack tab.
 * Answers { user, entitlement }, or 401 when the token is unknown or was revoked.
 */
async function handle(req: Request, body: unknown): Promise<Response> {
  const service = stepstackService();
  const token = await service.authenticate(req.headers.get(TOKEN_HEADER));
  if (!token) return unauthorized();
  return json(await service.checkIn(token, body));
}

export async function GET(req: Request) {
  try {
    return await handle(req, {});
  } catch (e) {
    return errorResponse(e);
  }
}

export async function POST(req: Request) {
  try {
    return await handle(req, await readJson(req));
  } catch (e) {
    return errorResponse(e);
  }
}

export function OPTIONS() {
  return preflight();
}
