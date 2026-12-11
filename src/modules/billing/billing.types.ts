import type { PlanId, Product } from "@/config/pricing";

export type Purchase = {
  id: string;
  user_id: string;
  product: Product;
  plan: PlanId;
  amount_paise: number;
  currency: string;
  status: "created" | "paid";
  razorpay_order_id: string;
  razorpay_payment_id: string | null;
  created_at: string;
  paid_at: string | null;
  expires_at: string | null;
};

/** A paid purchase as the admin pages list it. */
export type PaidPurchase = Pick<Purchase, "user_id" | "product" | "plan" | "amount_paise" | "currency" | "paid_at" | "expires_at">;

/** A person's current Premium access, for showing on their profile. `expiresAt` null = lifetime. */
export type PremiumStatus = {
  plan: PlanId;
  amountPaise: number;
  currency: string;
  paidAt: string | null;
  expiresAt: string | null;
};

/** What the browser needs to open Razorpay Checkout. */
export type CheckoutOrder = {
  keyId: string;
  orderId: string;
  amount: number; // paise
  currency: string;
  planName: string;
};
