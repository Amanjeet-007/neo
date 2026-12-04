export type PlanBilling = "one_time" | "month" | "year";

export type ProjectPlan = {
  id: string;
  project_id: string;
  name: string;
  description: string;
  price_amount: number; // smallest unit (paise)
  currency: string;
  billing: PlanBilling;
  features: string[];
  is_highlighted: boolean;
  is_active: boolean;
  sort_order: number;
  created_at: string;
};

export function formatPrice(plan: Pick<ProjectPlan, "price_amount" | "currency" | "billing">) {
  if (plan.price_amount === 0) return "Free";
  const value = new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: plan.currency,
    maximumFractionDigits: plan.price_amount % 100 === 0 ? 0 : 2,
  }).format(plan.price_amount / 100);
  const suffix = { one_time: " once", month: "/mo", year: "/yr" }[plan.billing];
  return `${value}${suffix}`;
}
