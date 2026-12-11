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
 * `intlPrice` / `intlUsdPrice` are a second, fixed price for visitors outside India (see /pricing's
 * currency toggle): `intlUsdPrice` is the dollar amount shown, `intlPrice` is the INR amount actually
 * charged through Razorpay (which only takes INR), set so it lands close to that dollar amount.
 * null on both means the plan has no international price, so everyone pays `price` in INR.
 * Unlike `price`, these are not yet editable from Admin → Pricing: change them here and redeploy.
 *
 * Plan ids are unique across products (StepStack ids start with "ss_"), so a price key or a purchase row
 * always points at one plan. The database checks the same list (supabase/migrations/0009_neo_half_plan.sql).
 */
export const PRODUCTS = ["neo", "stepstack"] as const;
export type Product = (typeof PRODUCTS)[number];

export const productNames: Record<Product, string> = { neo: "Neo", stepstack: "StepStack" };

export const premiumPlans = [
  {
    id: "half",
    product: "neo",
    name: "6 months",
    defaultPrice: 399,
    defaultListPrice: 599,
    months: 6,
    note: "One payment. Every course and its projects, for 6 months.",
    // International visitors pay this fixed price instead (see intlUsdPrice for the $ shown).
    intlPrice: 999,
    intlUsdPrice: 12,
  },
  {
    id: "year",
    product: "neo",
    name: "1 year",
    defaultPrice: 499,
    defaultListPrice: 899,
    /** Access lasts this many months from the payment. null = for as long as the product runs. */
    months: 12,
    note: "One payment. Every course and its projects, for a year.",
    intlPrice: 1599,
    intlUsdPrice: 19,
  },
  {
    id: "lifetime",
    product: "neo",
    name: "Lifetime",
    defaultPrice: 1999,
    defaultListPrice: null,
    months: null,
    note: "One payment. Every course and its projects, for as long as Neo runs.",
    intlPrice: 5699,
    intlUsdPrice: 69,
  },
  // StepStack: ₹99 a month, less per month the longer the plan. Every price is a round figure ending in 9.
  // No international price yet: foreign cards are charged this INR amount directly (see /pricing).
  {
    id: "ss_month",
    product: "stepstack",
    name: "1 month",
    defaultPrice: 99,
    defaultListPrice: null,
    months: 1,
    note: "Try every Premium feature for a month.",
    intlPrice: null,
    intlUsdPrice: null,
  },
  {
    id: "ss_quarter",
    product: "stepstack",
    name: "3 months",
    defaultPrice: 279,
    defaultListPrice: 299,
    months: 3,
    note: "Every Premium feature for 3 months.",
    intlPrice: null,
    intlUsdPrice: null,
  },
  {
    id: "ss_half",
    product: "stepstack",
    name: "6 months",
    defaultPrice: 499,
    defaultListPrice: 599,
    months: 6,
    note: "Every Premium feature for 6 months.",
    intlPrice: null,
    intlUsdPrice: null,
  },
  {
    id: "ss_year",
    product: "stepstack",
    name: "1 year",
    defaultPrice: 899,
    defaultListPrice: 1199,
    months: 12,
    note: "Every Premium feature for a year.",
    intlPrice: null,
    intlUsdPrice: null,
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
    intlPrice: null,
    intlUsdPrice: null,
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
  /** The INR amount charged to a visitor outside India, or null when this plan has no international price. */
  intlPrice: number | null;
  /** The dollar amount shown to a visitor outside India, or null when this plan has no international price. */
  intlUsdPrice: number | null;
  months: number | null;
  note: string;
};

/** Whole-number percent off the regular price, or null when the plan is not discounted. */
export const discountPercent = (plan: Pick<Plan, "price" | "listPrice">): number | null =>
  plan.listPrice && plan.listPrice > plan.price ? Math.round((1 - plan.price / plan.listPrice) * 100) : null;

/**
 * The rupee figure to show for this plan: the India price, or — when `intl` is true and the plan has
 * one — the rupee amount the international ($) price is set to line up with. This is shown next to the
 * dollar price so the two currencies read as the same offer; the actual international charge is in USD
 * (see BillingService.startCheckout), not this number.
 */
export const priceFor = (plan: Pick<Plan, "price" | "intlPrice">, intl: boolean): number =>
  (intl && plan.intlPrice) || plan.price;

/** Razorpay cannot take less than ₹1. The top limit only guards against a typo. */
export const MIN_PRICE = 1;
export const MAX_PRICE = 100_000;

/** The fixed part of a plan (product, name, length, note). For the price, use getPlans(). */
export const planById = (id: unknown) => premiumPlans.find((p) => p.id === id) ?? null;

/** The plans of one product, in the order they are shown. */
export const plansOf = (product: Product) => premiumPlans.filter((p) => p.product === product);

export const formatRupees = (n: number) => `₹${n.toLocaleString("en-IN")}`;
export const formatDollars = (n: number) => `$${n.toLocaleString("en-US")}`;

/** Formats a purchase's amount (already divided by 100) in whichever currency it was actually charged in. */
export const formatMoney = (amountMajor: number, currency: string) =>
  currency === "USD" ? formatDollars(amountMajor) : formatRupees(amountMajor);
