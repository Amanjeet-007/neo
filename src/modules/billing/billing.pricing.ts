import "server-only";
import { unstable_cache } from "next/cache";
import { cache } from "react";
import { MAX_PRICE, MIN_PRICE, premiumPlans, type Plan, type PlanId } from "@/config/pricing";
import { AppError } from "@/lib/action-result";
import { getAdminClient } from "@/lib/supabase/admin";
import { SettingsRepository } from "@/modules/theme/theme.repository";

/**
 * The price of each Premium plan lives in the `site_settings` table (keys `price_year`, `price_lifetime`),
 * so it can be changed from Admin → Pricing without a new deploy. It is not a new table, so no migration is needed.
 */
export const PRICES_TAG = "plan-prices";
const keyOf = (id: PlanId) => `price_${id}`;
const settings = () => new SettingsRepository(getAdminClient());

const isValidPrice = (n: unknown): n is number =>
  typeof n === "number" && Number.isInteger(n) && n >= MIN_PRICE && n <= MAX_PRICE;

// Read on every locked-lesson page, so it is cached. Saving new prices expires the tag at once.
const readPrices = unstable_cache(
  async () => {
    const stored = await settings().getMany(premiumPlans.map((p) => keyOf(p.id)));
    const prices: Partial<Record<PlanId, number>> = {};
    for (const p of premiumPlans) {
      const n = Number(stored[keyOf(p.id)]);
      if (isValidPrice(n)) prices[p.id] = n;
    }
    return prices;
  },
  [PRICES_TAG],
  { tags: [PRICES_TAG], revalidate: 300 },
);

/** The plans with today's prices. A database problem must never stop sales: fall back to the default prices. */
export const getPlans = cache(async (): Promise<Plan[]> => {
  let prices: Partial<Record<PlanId, number>> = {};
  try {
    prices = await readPrices();
  } catch (e) {
    console.error("[pricing] could not read prices, using the defaults", e);
  }
  return premiumPlans.map((p) => ({ id: p.id, name: p.name, years: p.years, note: p.note, price: prices[p.id] ?? p.defaultPrice }));
});

/** Saves the prices of the given plans (whole rupees). Throws a message that is safe to show. */
export async function savePlanPrices(input: Partial<Record<PlanId, unknown>>): Promise<void> {
  for (const p of premiumPlans) {
    const price = input[p.id];
    if (price === undefined) continue;
    if (!isValidPrice(price)) {
      throw new AppError(`The price of "${p.name}" must be a whole number from ₹${MIN_PRICE} to ₹${MAX_PRICE.toLocaleString("en-IN")}.`);
    }
    await settings().set(keyOf(p.id), String(price));
  }
}
