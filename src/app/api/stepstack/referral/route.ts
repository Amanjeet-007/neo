import { errorResponse, json, preflight, TOKEN_HEADER, unauthorized } from "@/modules/stepstack/stepstack.http";
import { stepstackService } from "@/modules/stepstack/stepstack.service";

/**
 * GET, with the extension's token: { code, link, joined, cap, days } — this person's invite link and how many
 * friends joined through it. The extension shows it under "Invite friends".
 */
export async function GET(req: Request) {
  try {
    const service = stepstackService();
    const token = await service.authenticate(req.headers.get(TOKEN_HEADER));
    if (!token) return unauthorized();
    return json(await service.referralInfo(token.user_id));
  } catch (e) {
    return errorResponse(e);
  }
}

export function OPTIONS() {
  return preflight();
}
