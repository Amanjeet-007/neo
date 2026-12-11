import "server-only";
import { z } from "zod";
import { getRazorpayEnv } from "@/config/env";
import { planById, productNames, type Product } from "@/config/pricing";
import { siteConfig } from "@/config/site";
import { AppError } from "@/lib/action-result";
import { getAdminClient } from "@/lib/supabase/admin";
import { expiryFor } from "./billing.expiry";
import { getPlans } from "./billing.pricing";
import { BillingRepository } from "./billing.repository";
import type { CheckoutOrder, PaidPurchase, PremiumStatus, Purchase } from "./billing.types";
import { createRazorpayOrder, verifyPaymentSignature, verifyWebhookSignature } from "./razorpay.client";

const confirmSchema = z.object({
  razorpay_order_id: z.string().min(1).max(100),
  razorpay_payment_id: z.string().min(1).max(100),
  razorpay_signature: z.string().min(1).max(200),
});

/** Razorpay events that mean "this order is paid". */
const webhookSchema = z.object({
  event: z.string(),
  payload: z.object({
    payment: z.object({ entity: z.object({ id: z.string(), order_id: z.string().nullable(), amount: z.number() }) }),
  }),
});

export class BillingService {
  constructor(private readonly repo: BillingRepository) {}

  /** Payments can be taken only when the Razorpay keys are set. */
  get enabled(): boolean {
    return getRazorpayEnv() !== null;
  }

  /**
   * Step 1: create the order (the price and currency come from our database, never from the browser).
   * `intl` only ever picks between the two amounts we already set for this plan (see config/pricing.ts
   * and priceFor): the browser cannot name a price, only ask for the India or the international one.
   * International orders are charged in USD, which needs that currency enabled on the Razorpay account.
   */
  async startCheckout(userId: string, planId: unknown, intl = false): Promise<CheckoutOrder> {
    const keys = getRazorpayEnv();
    if (!keys) throw new AppError("Payments are not open yet.", 503);
    const product = planById(planId)?.product;
    const plan = product ? (await getPlans(product)).find((p) => p.id === planId) : undefined;
    if (!plan) throw new AppError("Unknown plan.");

    const chargeIntl = intl && plan.intlUsdPrice !== null;
    const amount = (chargeIntl ? plan.intlUsdPrice! : plan.price) * 100;
    const currency = chargeIntl ? "USD" : "INR";
    const order = await createRazorpayOrder(keys, {
      amount,
      currency,
      receipt: `${plan.product === "neo" ? "neo" : "ss"}_${Date.now()}`,
      notes: { product: plan.product, plan: plan.id, user: userId },
    });
    await this.repo.create({
      user_id: userId,
      product: plan.product,
      plan: plan.id,
      amount_paise: amount,
      currency: order.currency,
      razorpay_order_id: order.id,
    });
    const productName = plan.product === "neo" ? siteConfig.name : productNames[plan.product];
    return { keyId: keys.keyId, orderId: order.id, amount, currency: order.currency, planName: `${productName} Premium: ${plan.name}` };
  }

  /** Step 2: the browser finished paying and sends what Razorpay gave it. Checked with the secret key. */
  async confirmPayment(userId: string, input: unknown): Promise<void> {
    const keys = getRazorpayEnv();
    if (!keys) throw new AppError("Payments are not open yet.", 503);
    const parsed = confirmSchema.safeParse(input);
    if (!parsed.success) throw new AppError("The payment details could not be read.");
    const { razorpay_order_id: orderId, razorpay_payment_id: paymentId, razorpay_signature: signature } = parsed.data;

    if (!verifyPaymentSignature(keys.keySecret, orderId, paymentId, signature)) {
      throw new AppError("The payment could not be verified.", 400);
    }
    const purchase = await this.repo.byOrderId(orderId);
    // The order must belong to the person confirming it.
    if (!purchase || purchase.user_id !== userId) throw new AppError("We could not find this payment.", 404);
    await this.settle(purchase, paymentId);
  }

  /**
   * The webhook is the safety net: it marks the purchase paid even if the browser closed
   * before step 2. Returns false when the signature is wrong.
   */
  async handleWebhook(rawBody: string, signature: string | null): Promise<boolean> {
    const keys = getRazorpayEnv();
    if (!keys?.webhookSecret) throw new AppError("Webhook secret is not set.", 503);
    if (!signature || !verifyWebhookSignature(keys.webhookSecret, rawBody, signature)) return false;

    let json: unknown;
    try {
      json = JSON.parse(rawBody);
    } catch {
      return true; // signed but not something we use
    }
    const event = webhookSchema.safeParse(json);
    // Only a captured payment unlocks Premium. Other events are acknowledged and ignored.
    if (!event.success || event.data.event !== "payment.captured") return true;

    const { id, order_id, amount } = event.data.payload.payment.entity;
    if (!order_id) return true;
    const purchase = await this.repo.byOrderId(order_id);
    if (purchase && purchase.amount_paise === amount) await this.settle(purchase, id);
    return true;
  }

  private async settle(purchase: Purchase, paymentId: string): Promise<void> {
    if (purchase.status === "paid") return;
    // Buying again before the current plan ends adds the new time after it, so no paid day is lost.
    const current = await this.repo.latestExpiry(purchase.user_id, purchase.product);
    const from = current && new Date(current).getTime() > Date.now() ? new Date(current) : new Date();
    await this.repo.markPaid(purchase.razorpay_order_id, paymentId, expiryFor(purchase.plan, from));
  }

  /** Paid purchases of one product (or of all when none is named), newest first. For the admin pages. */
  paidPurchases(product?: Product): Promise<PaidPurchase[]> {
    return this.repo.listPaid(product);
  }

  /** Does the person have a running Premium plan for this product? Neo when no product is named. */
  hasPremium(userId: string, product: Product = "neo"): Promise<boolean> {
    return this.repo.hasActive(userId, product);
  }

  /** The person's current Premium plan for this product and when it ends, or null if they have none. */
  premiumStatus(userId: string, product: Product = "neo"): Promise<PremiumStatus | null> {
    return this.repo.activePurchase(userId, product);
  }

  /** Does the person own Neo Lifetime? */
  hasNeoLifetime(userId: string): Promise<boolean> {
    return this.repo.hasLifetime(userId, "neo");
  }
}

export const billingService = () => new BillingService(new BillingRepository(getAdminClient()));
