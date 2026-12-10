/**
 * Premium plans. One-time payments, no subscription. Prices are in rupees.
 *
 * `defaultPrice` is only the starting value. The real price is kept in the database and changed
 * from Admin → Pricing (see src/modules/billing/billing.pricing.ts); this default is used until
 * a price has been saved there, and if the database cannot be read.
 * The server reads the price when it creates a Razorpay order, so the browser can never choose what it pays.
 *
 * `defaultListPrice` is the regular price, shown struck through next to the price when it is higher
 * (a discount). null = no regular price, so no discount is shown. It is also changed from Admin → Pricing.
 * Only `price` is ever charged.
 */
export const premiumPlans = [
  {
    id: "year",
    name: "1 year",
    defaultPrice: 499,
    defaultListPrice: 899,
    /** Access lasts this many years from the payment. null = for as long as Neo runs. */
    years: 1,
    note: "One payment. Every course and its projects, for a year.",
  },
  {
    id: "lifetime",
    name: "Lifetime",
    defaultPrice: 1999,
    defaultListPrice: null,
    years: null,
    note: "One payment. Every course and its projects, for as long as Neo runs.",
  },
] as const;

export type PlanId = (typeof premiumPlans)[number]["id"];

/** A plan with the price that is in force now. `listPrice` is the regular price, or null when there is none. */
export type Plan = { id: PlanId; name: string; price: number; listPrice: number | null; years: number | null; note: string };

/** Whole-number percent off the regular price, or null when the plan is not discounted. */
export const discountPercent = (plan: Pick<Plan, "price" | "listPrice">): number | null =>
  plan.listPrice && plan.listPrice > plan.price ? Math.round((1 - plan.price / plan.listPrice) * 100) : null;

/** Razorpay cannot take less than ₹1. The top limit only guards against a typo. */
export const MIN_PRICE = 1;
export const MAX_PRICE = 100_000;

/** The fixed part of a plan (name, length, note). For the price, use getPlans(). */
export const planById = (id: unknown) => premiumPlans.find((p) => p.id === id) ?? null;

export const formatRupees = (n: number) => `₹${n.toLocaleString("en-IN")}`;
