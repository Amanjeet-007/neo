import { errorResponse, json, preflight } from "@/modules/stepstack/stepstack.http";
import { stepstackService } from "@/modules/stepstack/stepstack.service";

/**
 * GET, no token: { freemium, premiumUrl, plans }. The extension reads it about once a day to know whether
 * the free limits are on (switched in Admin → StepStack) and to show today's prices.
 */
export async function GET() {
  try {
    return json(await stepstackService().publicConfig());
  } catch (e) {
    return errorResponse(e);
  }
}

export function OPTIONS() {
  return preflight();
}
