import { planById } from "@/config/pricing";

/** When access from this plan ends, counted from `from`. null = never (lifetime), or an unknown plan. */
export function expiryFor(plan: unknown, from = new Date()): Date | null {
  const months = planById(plan)?.months ?? null;
  if (months === null) return null;
  const end = new Date(from);
  const day = end.getDate();
  end.setMonth(end.getMonth() + months);
  // 31 Jan + 1 month would roll over into March: stop at the last day of February instead.
  if (end.getDate() !== day) end.setDate(0);
  return end;
}
