import { errorResponse, json, preflight, readJson, TOKEN_HEADER, unauthorized } from "@/modules/stepstack/stepstack.http";
import { stepstackService } from "@/modules/stepstack/stepstack.service";
import type { StepstackToken } from "@/modules/stepstack/stepstack.types";

/**
 * StepStack sync, with the extension's token in the X-StepStack-Token header.
 * GET: { userId, roadmaps, state } — everything synced so far.
 * POST { roadmaps, state?: { data, baseVersion } }: saves what the extension merged; 409 when another browser
 *   wrote in between (merge again), 403 when sync needs Premium.
 * DELETE: removes everything synced. Browsers keep their own copies.
 */
const MAX_BODY_CHARS = 4_000_000; // Vercel stops request bodies at 4.5 MB

async function withToken(req: Request, fn: (token: StepstackToken) => Promise<Response>): Promise<Response> {
  try {
    const token = await stepstackService().authenticate(req.headers.get(TOKEN_HEADER));
    if (!token) return unauthorized();
    return await fn(token);
  } catch (e) {
    return errorResponse(e);
  }
}

export function GET(req: Request) {
  return withToken(req, async (token) => json(await stepstackService().pull(token)));
}

export function POST(req: Request) {
  return withToken(req, async (token) => json(await stepstackService().push(token, await readJson(req, MAX_BODY_CHARS))));
}

export function DELETE(req: Request) {
  return withToken(req, async (token) => {
    await stepstackService().deleteSynced(token);
    return json({ ok: true });
  });
}

export function OPTIONS() {
  return preflight();
}
