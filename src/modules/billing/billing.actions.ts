"use server";

import { revalidateTag } from "next/cache";
import { z } from "zod";
import { MAX_PRICE, MIN_PRICE, premiumPlans, type PlanId } from "@/config/pricing";
import { AppError, ok, toResult, type ActionResult } from "@/lib/action-result";
import { authService } from "@/modules/auth/auth.service";
import { PRICES_TAG, savePlanPrices, type PriceInput } from "./billing.pricing";
import { billingService } from "./billing.service";
import type { CheckoutOrder } from "./billing.types";

/**
 * Opens an order for the signed-in user. Needs an account so the purchase belongs to someone.
 * `intl` only chooses between the plan's two already-set prices (see config/pricing.ts);
 * the browser can never say what the amount itself should be.
 */
export async function startCheckoutAction(planId: string, intl = false): Promise<ActionResult<CheckoutOrder>> {
  try {
    const userId = await authService.requireUserId();
    return ok(await billingService().startCheckout(userId, planId, intl));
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

const priceSchema = z.number().int().min(MIN_PRICE).max(MAX_PRICE);
const entrySchema = z.object({ price: priceSchema, listPrice: priceSchema.nullable() });

/** Any subset of the plans; every key must be a real plan id. */
const pricesSchema = z.partialRecord(z.enum(premiumPlans.map((p) => p.id) as [PlanId, ...PlanId[]]), entrySchema);

/**
 * Admin → Pricing: sets what Premium costs from now on, and the regular price shown struck through
 * (null = no discount shown). Past purchases keep the price they paid.
 */
export async function setPlanPricesAction(prices: Partial<Record<PlanId, PriceInput>>): Promise<ActionResult<null>> {
  try {
    await authService.requireAdmin();
    const parsed = pricesSchema.safeParse(prices);
    if (!parsed.success) {
      throw new AppError(`Each price must be a whole number from ₹${MIN_PRICE} to ₹${MAX_PRICE.toLocaleString("en-IN")}.`);
    }
    await savePlanPrices(parsed.data);
    revalidateTag(PRICES_TAG, { expire: 0 });
    return ok(null);
  } catch (e) {
    return toResult(e);
  }
}
