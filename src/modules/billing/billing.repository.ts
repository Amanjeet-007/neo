import type { Product } from "@/config/pricing";
import { BaseRepository } from "@/modules/core/base.repository";
import type { PaidPurchase, Purchase, PremiumStatus } from "./billing.types";

/** PostgREST filter: no end date (lifetime), or an end date still ahead. */
const notExpired = () => `expires_at.is.null,expires_at.gt.${new Date().toISOString()}`;

/**
 * Every read that decides access takes the product: a StepStack purchase must never unlock Neo, and the other way round.
 */
export class BillingRepository extends BaseRepository {
  async create(
    row: Pick<Purchase, "user_id" | "product" | "plan" | "amount_paise" | "currency" | "razorpay_order_id">,
  ): Promise<void> {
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

  /** The paid purchase of this product that has not run out and lasts longest (lifetime first), or null. */
  async activePurchase(userId: string, product: Product): Promise<PremiumStatus | null> {
    const rows = this.unwrap(
      await this.db
        .from("purchases")
        .select("plan, amount_paise, currency, paid_at, expires_at")
        .eq("user_id", userId)
        .eq("product", product)
        .eq("status", "paid")
        .or(notExpired()),
    ) as Pick<Purchase, "plan" | "amount_paise" | "currency" | "paid_at" | "expires_at">[];
    if (rows.length === 0) return null;
    const best = [...rows].sort((a, b) => {
      if (a.expires_at === null) return -1;
      if (b.expires_at === null) return 1;
      return b.expires_at.localeCompare(a.expires_at);
    })[0];
    return { plan: best.plan, amountPaise: best.amount_paise, currency: best.currency, paidAt: best.paid_at, expiresAt: best.expires_at };
  }

  /** The latest end date of this person's paid purchases of a product (null when none, or none timed). */
  async latestExpiry(userId: string, product: Product): Promise<string | null> {
    const rows = this.unwrap(
      await this.db
        .from("purchases")
        .select("expires_at")
        .eq("user_id", userId)
        .eq("product", product)
        .eq("status", "paid")
        .not("expires_at", "is", null)
        .order("expires_at", { ascending: false })
        .limit(1),
    ) as Pick<Purchase, "expires_at">[];
    return rows[0]?.expires_at ?? null;
  }

  /** Every paid purchase (of one product, or of all), newest first. For the admin pages. */
  async listPaid(product?: Product): Promise<PaidPurchase[]> {
    let query = this.db
      .from("purchases")
      .select("user_id, product, plan, amount_paise, currency, paid_at, expires_at")
      .eq("status", "paid");
    if (product) query = query.eq("product", product);
    return this.unwrap(await query.order("paid_at", { ascending: false }));
  }

  /** Is there a paid purchase of this product that has not run out? */
  async hasActive(userId: string, product: Product): Promise<boolean> {
    const rows = this.unwrap(
      await this.db
        .from("purchases")
        .select("id")
        .eq("user_id", userId)
        .eq("product", product)
        .eq("status", "paid")
        .or(notExpired())
        .limit(1),
    );
    return rows.length > 0;
  }

  /** Does this person own Neo Lifetime? (It comes with 30 days of StepStack.) */
  async hasLifetime(userId: string, product: Product): Promise<boolean> {
    const rows = this.unwrap(
      await this.db
        .from("purchases")
        .select("id")
        .eq("user_id", userId)
        .eq("product", product)
        .eq("status", "paid")
        .is("expires_at", null)
        .limit(1),
    );
    return rows.length > 0;
  }
}
