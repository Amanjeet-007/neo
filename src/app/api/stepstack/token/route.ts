import { errorResponse, json, preflight, readJson } from "@/modules/stepstack/stepstack.http";
import { stepstackService } from "@/modules/stepstack/stepstack.service";

/**
 * POST { code, code_verifier, redirect_uri, label? }
 * The extension trades the one-time code from /stepstack/connect for a token for this browser.
 * Answers { token, user, entitlement }. The token is shown only here; Neo keeps only its hash.
 */
export async function POST(req: Request) {
  try {
    return json(await stepstackService().exchange(await readJson(req)));
  } catch (e) {
    return errorResponse(e);
  }
}

export function OPTIONS() {
  return preflight();
}
