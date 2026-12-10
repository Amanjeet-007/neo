import "server-only";
import { AppError } from "@/lib/action-result";

/**
 * Helpers for the /api/stepstack/* route handlers, which the extension calls.
 *
 * The extension sends its token in the X-StepStack-Token header (not Authorization, which Clerk reads
 * as a session token). No cookies are involved, so allowing any origin is safe: without a valid token
 * nothing is returned.
 */
export const TOKEN_HEADER = "x-stepstack-token";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, X-StepStack-Token",
  "Access-Control-Max-Age": "86400",
};

export function json(body: unknown, status = 200): Response {
  return Response.json(body, { status, headers: { ...CORS, "Cache-Control": "no-store" } });
}

/** The answer to the browser's CORS preflight. */
export function preflight(): Response {
  return new Response(null, { status: 204, headers: CORS });
}

export function unauthorized(): Response {
  return json({ error: "Not connected. Connect StepStack to your Neo account again.", code: "unauthorized" }, 401);
}

/** AppError messages are safe to show; anything else is logged and hidden. */
export function errorResponse(e: unknown): Response {
  if (e instanceof AppError) return json({ error: e.message }, e.status);
  console.error("[stepstack api]", e);
  return json({ error: "Something went wrong. Please try again." }, 500);
}

/** The request body as JSON, or {} when there is none. Most bodies are small; sync passes a larger limit. */
export async function readJson(req: Request, maxChars = 20_000): Promise<unknown> {
  const declared = Number(req.headers.get("content-length") ?? 0);
  if (declared > maxChars * 4) throw new AppError("Request too large.", 413);
  const text = await req.text();
  if (text.length > maxChars) throw new AppError("Too much data in one request.", 413);
  if (!text.trim()) return {};
  try {
    return JSON.parse(text);
  } catch {
    throw new AppError("The request could not be read.", 400);
  }
}
