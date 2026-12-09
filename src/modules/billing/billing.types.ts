import type { PlanId } from "@/config/pricing";

export type Purchase = {
  id: string;
  user_id: string;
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

/** What the browser needs to open Razorpay Checkout. */
export type CheckoutOrder = {
  keyId: string;
  orderId: string;
  amount: number; // paise
  currency: string;
  planName: string;
};
