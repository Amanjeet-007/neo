import { AppError } from "@/lib/action-result";
import { billingService } from "@/modules/billing/billing.service";

/**
 * Razorpay → us. Set this URL in Razorpay Dashboard → Webhooks, with the event "payment.captured"
 * and the same secret as RAZORPAY_WEBHOOK_SECRET. The signature is checked over the raw body.
 */
export async function POST(request: Request) {
  const rawBody = await request.text();
  try {
    const valid = await billingService().handleWebhook(rawBody, request.headers.get("x-razorpay-signature"));
    return valid ? Response.json({ ok: true }) : Response.json({ ok: false }, { status: 400 });
  } catch (e) {
    if (e instanceof AppError) return Response.json({ ok: false, error: e.message }, { status: e.status });
    console.error(e);
    // A non-2xx answer makes Razorpay retry later.
    return Response.json({ ok: false }, { status: 500 });
  }
}
