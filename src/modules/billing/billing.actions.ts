"use server";

import { ok, toResult, type ActionResult } from "@/lib/action-result";
import { authService } from "@/modules/auth/auth.service";
import { billingService } from "./billing.service";
import type { CheckoutOrder } from "./billing.types";

/** Opens an order for the signed-in user. Needs an account so the purchase belongs to someone. */
export async function startCheckoutAction(planId: string): Promise<ActionResult<CheckoutOrder>> {
  try {
    const userId = await authService.requireUserId();
    return ok(await billingService().startCheckout(userId, planId));
  } catch (e) {
    return toResult(e);
  }
}

/** Called by the browser after Razorpay Checkout succeeds. */
export async function confirmPaymentAction(payment: {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}): Promise<ActionResult> {
  try {
    const userId = await authService.requireUserId();
    await billingService().confirmPayment(userId, payment);
    return ok(undefined);
  } catch (e) {
    return toResult(e);
  }
}
