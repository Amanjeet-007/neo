/**
 * Premium plans, shown on locked lessons. One-time payments, no subscription.
 * Prices are in rupees. Payments are not connected yet, so these are display-only.
 */
export const premiumPlans = [
  {
    id: "year",
    name: "1 year",
    price: 499,
    note: "One payment. Every course and topic for a year.",
  },
  {
    id: "lifetime",
    name: "Lifetime",
    price: 1999,
    note: "One payment. Every course and topic, for as long as Neo runs.",
  },
] as const;

export const formatRupees = (n: number) => `₹${n.toLocaleString("en-IN")}`;
