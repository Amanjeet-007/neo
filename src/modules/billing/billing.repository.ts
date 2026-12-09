import { BaseRepository } from "@/modules/core/base.repository";
import type { Purchase } from "./billing.types";

export class BillingRepository extends BaseRepository {
  async create(row: Pick<Purchase, "user_id" | "plan" | "amount_paise" | "razorpay_order_id">): Promise<void> {
    this.unwrapMaybe(await this.db.from("purchases").insert(row));
  }

  async byOrderId(orderId: string): Promise<Purchase | null> {
    return this.unwrapMaybe(
      await this.db.from("purchases").select("*").eq("razorpay_order_id", orderId).maybeSingle<Purchase>(),
    );
  }

  /**
   * Marks the purchase paid. Safe to call twice (browser confirmation and webhook both do):
   * only the call that finds it still "created" changes anything.
   */
  async markPaid(orderId: string, paymentId: string, expiresAt: Date | null): Promise<void> {
    this.unwrapMaybe(
      await this.db
        .from("purchases")
        .update({
          status: "paid",
          razorpay_payment_id: paymentId,
          paid_at: new Date().toISOString(),
          expires_at: expiresAt?.toISOString() ?? null,
        })
        .eq("razorpay_order_id", orderId)
        .eq("status", "created"),
    );
  }

  /** Is there a paid purchase that has not run out? */
  async hasActive(userId: string): Promise<boolean> {
    const rows = this.unwrap(
      await this.db
        .from("purchases")
        .select("id")
        .eq("user_id", userId)
        .eq("status", "paid")
        .or(`expires_at.is.null,expires_at.gt.${new Date().toISOString()}`)
        .limit(1),
    );
    return rows.length > 0;
  }
}
