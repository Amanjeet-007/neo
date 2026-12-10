/**
 * Premium plans for both products Neo sells: Neo itself (courses) and StepStack (the Chrome extension).
 * One-time payments, no subscription. Prices are in rupees.
 *
 * `defaultPrice` is only the starting value. The real price is kept in the database and changed
 * from Admin → Pricing (see src/modules/billing/billing.pricing.ts); this default is used until
 * a price has been saved there, and if the database cannot be read.
 * The server reads the price when it creates a Razorpay order, so the browser can never choose what it pays.
 *
 * `defaultListPrice` is the regular price, shown struck through next to the price when it is higher
 * (a discount). null = no regular price, so no discount is shown. It is also changed from Admin → Pricing.
 * Only `price` is ever charged.
 *
 * Plan ids are unique across products (StepStack ids start with "ss_"), so a price key or a purchase row
 * always points at one plan. The database checks the same list (supabase/migrations/0007_stepstack.sql).
 */
export const PRODUCTS = ["neo", "stepstack"] as const;
export type Product = (typeof PRODUCTS)[number];

export const productNames: Record<Product, string> = { neo: "Neo", stepstack: "StepStack" };

export const premiumPlans = [
  {
    id: "year",
    product: "neo",
    name: "1 year",
    defaultPrice: 499,
    defaultListPrice: 899,
    /** Access lasts this many months from the payment. null = for as long as the product runs. */
    months: 12,
    note: "One payment. Every course and its projects, for a year.",
  },
  {
    id: "lifetime",
    product: "neo",
    name: "Lifetime",
    defaultPrice: 1999,
    defaultListPrice: null,
    months: null,
    note: "One payment. Every course and its projects, for as long as Neo runs.",
  },
  // StepStack: ₹99 a month, less per month the longer the plan. Every price is a round figure ending in 9.
  {
    id: "ss_month",
    product: "stepstack",
    name: "1 month",
    defaultPrice: 99,
    defaultListPrice: null,
    months: 1,
    note: "Try every Premium feature for a month.",
  },
  {
    id: "ss_quarter",
    product: "stepstack",
    name: "3 months",
    defaultPrice: 279,
    defaultListPrice: 299,
    months: 3,
    note: "Every Premium feature for 3 months.",
  },
  {
    id: "ss_half",
    product: "stepstack",
    name: "6 months",
    defaultPrice: 499,
    defaultListPrice: 599,
    months: 6,
    note: "Every Premium feature for 6 months.",
  },
  {
    id: "ss_year",
    product: "stepstack",
    name: "1 year",
    defaultPrice: 899,
    defaultListPrice: 1199,
    months: 12,
    note: "Every Premium feature for a year.",
  },
  {
    id: "ss_lifetime",
    product: "stepstack",
    name: "Lifetime",
    defaultPrice: 1799,
    // No regular price on purpose: Lifetime is simply Lifetime.
    defaultListPrice: null,
    months: null,
    note: "One payment. Every Premium feature, for as long as StepStack runs.",
  },
] as const;

export type PlanId = (typeof premiumPlans)[number]["id"];

/** A plan with the price that is in force now. `listPrice` is the regular price, or null when there is none. */
export type Plan = {
  id: PlanId;
  product: Product;
  name: string;
  price: number;
  listPrice: number | null;
  months: number | null;
  note: string;
};

/** Whole-number percent off the regular price, or null when the plan is not discounted. */
export const discountPercent = (plan: Pick<Plan, "price" | "listPrice">): number | null =>
  plan.listPrice && plan.listPrice > plan.price ? Math.round((1 - plan.price / plan.listPrice) * 100) : null;

/** Razorpay cannot take less than ₹1. The top limit only guards against a typo. */
export const MIN_PRICE = 1;
export const MAX_PRICE = 100_000;

/** The fixed part of a plan (product, name, length, note). For the price, use getPlans(). */
export const planById = (id: unknown) => premiumPlans.find((p) => p.id === id) ?? null;

/** The plans of one product, in the order they are shown. */
export const plansOf = (product: Product) => premiumPlans.filter((p) => p.product === product);

export const formatRupees = (n: number) => `₹${n.toLocaleString("en-IN")}`;
