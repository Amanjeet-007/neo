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
 * The regular (struck-through) price is kept the same way under `list_price_year`, `list_price_lifetime`;
 * "0" there means "no regular price", so no discount is shown.
 */
export const PRICES_TAG = "plan-prices";
const keyOf = (id: PlanId) => `price_${id}`;
const listKeyOf = (id: PlanId) => `list_price_${id}`;
const settings = () => new SettingsRepository(getAdminClient());

const isValidPrice = (n: unknown): n is number =>
  typeof n === "number" && Number.isInteger(n) && n >= MIN_PRICE && n <= MAX_PRICE;

type StoredPrices = {
  prices: Partial<Record<PlanId, number>>;
  /** null = the admin removed the regular price. Missing = use the default. */
  listPrices: Partial<Record<PlanId, number | null>>;
};

// Read on every locked-lesson page, so it is cached. Saving new prices expires the tag at once.
const readPrices = unstable_cache(
  async (): Promise<StoredPrices> => {
    const stored = await settings().getMany(premiumPlans.flatMap((p) => [keyOf(p.id), listKeyOf(p.id)]));
    const out: StoredPrices = { prices: {}, listPrices: {} };
    for (const p of premiumPlans) {
      const n = Number(stored[keyOf(p.id)]);
      if (isValidPrice(n)) out.prices[p.id] = n;
      const raw = stored[listKeyOf(p.id)];
      if (raw === "0") out.listPrices[p.id] = null;
      else if (isValidPrice(Number(raw))) out.listPrices[p.id] = Number(raw);
    }
    return out;
  },
  [PRICES_TAG],
  { tags: [PRICES_TAG], revalidate: 300 },
);

/** The plans with today's prices. A database problem must never stop sales: fall back to the default prices. */
export const getPlans = cache(async (): Promise<Plan[]> => {
  let stored: StoredPrices = { prices: {}, listPrices: {} };
  try {
    stored = await readPrices();
  } catch (e) {
    console.error("[pricing] could not read prices, using the defaults", e);
  }
  return premiumPlans.map((p) => ({
    id: p.id,
    name: p.name,
    years: p.years,
    note: p.note,
    price: stored.prices[p.id] ?? p.defaultPrice,
    listPrice: p.id in stored.listPrices ? (stored.listPrices[p.id] ?? null) : p.defaultListPrice,
  }));
});

export type PriceInput = { price: number; listPrice: number | null };

/** Saves the price and regular price of the given plans (whole rupees). Throws a message that is safe to show. */
export async function savePlanPrices(input: Partial<Record<PlanId, PriceInput>>): Promise<void> {
  const range = `a whole number from ₹${MIN_PRICE} to ₹${MAX_PRICE.toLocaleString("en-IN")}`;
  // Check everything first, so a bad second plan does not leave the first one half saved.
  for (const p of premiumPlans) {
    const entry = input[p.id];
    if (!entry) continue;
    if (!isValidPrice(entry.price)) throw new AppError(`The price of "${p.name}" must be ${range}.`);
    if (entry.listPrice !== null) {
      if (!isValidPrice(entry.listPrice)) throw new AppError(`The regular price of "${p.name}" must be ${range}, or empty.`);
      if (entry.listPrice <= entry.price) {
        throw new AppError(`The regular price of "${p.name}" must be higher than its price, or empty for no discount.`);
      }
    }
  }
  for (const p of premiumPlans) {
    const entry = input[p.id];
    if (!entry) continue;
    await settings().set(keyOf(p.id), String(entry.price));
    await settings().set(listKeyOf(p.id), String(entry.listPrice ?? 0));
  }
}
