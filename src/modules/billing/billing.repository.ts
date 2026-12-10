import { BaseRepository } from "@/modules/core/base.repository";
import type { Purchase, PremiumStatus } from "./billing.types";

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

  /** The paid purchase that has not run out and lasts longest (lifetime first), or null. */
  async activePurchase(userId: string): Promise<PremiumStatus | null> {
    const rows = this.unwrap(
      await this.db
        .from("purchases")
        .select("plan, amount_paise, paid_at, expires_at")
        .eq("user_id", userId)
        .eq("status", "paid")
        .or(`expires_at.is.null,expires_at.gt.${new Date().toISOString()}`),
    ) as Pick<Purchase, "plan" | "amount_paise" | "paid_at" | "expires_at">[];
    if (rows.length === 0) return null;
    const best = [...rows].sort((a, b) => {
      if (a.expires_at === null) return -1;
      if (b.expires_at === null) return 1;
      return b.expires_at.localeCompare(a.expires_at);
    })[0];
    return { plan: best.plan, amountPaise: best.amount_paise, paidAt: best.paid_at, expiresAt: best.expires_at };
  }

  /** Every paid purchase, newest first. For the admin Users tab. */
  async listPaid(): Promise<Pick<Purchase, "user_id" | "plan" | "amount_paise" | "paid_at" | "expires_at">[]> {
    return this.unwrap(
      await this.db
        .from("purchases")
        .select("user_id, plan, amount_paise, paid_at, expires_at")
        .eq("status", "paid")
        .order("paid_at", { ascending: false }),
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
