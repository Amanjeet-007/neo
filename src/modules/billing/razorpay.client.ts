import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { AppError } from "@/lib/action-result";

/** The part of Razorpay we use: create an order, and check that a payment really came from Razorpay. */

const API = "https://api.razorpay.com/v1";

/** Constant-time comparison of two hex signatures. */
function sameSignature(expected: string, given: string): boolean {
  const a = Buffer.from(expected, "utf8");
  const b = Buffer.from(given, "utf8");
  return a.length === b.length && timingSafeEqual(a, b);
}

const hmac = (secret: string, text: string | Buffer) => createHmac("sha256", secret).update(text).digest("hex");

/** Razorpay Checkout hands the browser (order id, payment id, signature). This checks the signature. */
export function verifyPaymentSignature(
  keySecret: string,
  orderId: string,
  paymentId: string,
  signature: string,
): boolean {
  return sameSignature(hmac(keySecret, `${orderId}|${paymentId}`), signature);
}

/** Webhook calls are signed over the raw request body with the webhook secret. */
export function verifyWebhookSignature(webhookSecret: string, rawBody: string, signature: string): boolean {
  return sameSignature(hmac(webhookSecret, rawBody), signature);
}

/**
 * Creates an order in Razorpay. `amount` is in the currency's smallest unit (paise for INR, cents for USD).
 * Charging USD needs international payments turned on for the Razorpay account (Settings → Payment
 * Methods / Configuration, approved by Razorpay) — without that, this call fails for currency "USD"
 * and the visitor sees "Could not start the payment", even though INR orders keep working.
 */
export async function createRazorpayOrder(
  keys: { keyId: string; keySecret: string },
  order: { amount: number; currency: string; receipt: string; notes: Record<string, string> },
): Promise<{ id: string; amount: number; currency: string }> {
  const res = await fetch(`${API}/orders`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Basic ${Buffer.from(`${keys.keyId}:${keys.keySecret}`).toString("base64")}`,
    },
    body: JSON.stringify({ amount: order.amount, currency: order.currency, receipt: order.receipt, notes: order.notes }),
    cache: "no-store",
  });
  if (!res.ok) {
    // The body says why (wrong keys, bad amount, currency not enabled...). Log it; show the visitor something plain.
    console.error("[razorpay] create order failed", res.status, await res.text());
    throw new AppError("Could not start the payment. Please try again in a moment.", 502);
  }
  return (await res.json()) as { id: string; amount: number; currency: string };
}
