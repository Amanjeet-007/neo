/**
 * Premium plans. One-time payments, no subscription. Prices are in rupees.
 * The server reads the price from here when it creates a Razorpay order, so the
 * browser can never choose what it pays.
 */
export const premiumPlans = [
  {
    id: "year",
    name: "1 year",
    price: 499,
    /** Access lasts this many years from the payment. null = for as long as Neo runs. */
    years: 1,
    note: "One payment. Every course and its projects, for a year.",
  },
  {
    id: "lifetime",
    name: "Lifetime",
    price: 1999,
    years: null,
    note: "One payment. Every course and its projects, for as long as Neo runs.",
  },
] as const;

export type PlanId = (typeof premiumPlans)[number]["id"];

export const planById = (id: unknown) => premiumPlans.find((p) => p.id === id) ?? null;

export const formatRupees = (n: number) => `₹${n.toLocaleString("en-IN")}`;
