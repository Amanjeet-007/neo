"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { discountPercent, formatRupees, MAX_PRICE, MIN_PRICE, premiumPlans, type Plan, type PlanId } from "@/config/pricing";
import type { ActionResult } from "@/lib/action-result";
import type { PriceInput } from "../billing.pricing";

type Prices = Partial<Record<PlanId, PriceInput>>;

/**
 * Admin → Pricing: per plan, the price that is charged and an optional regular price.
 * When the regular price is higher, buyers see it struck through with the percent off.
 */
export function PricingForm({ plans, save }: { plans: Plan[]; save: (prices: Prices) => Promise<ActionResult<null>> }) {
  // Kept as text while typing, so a half-typed number is not rewritten. An empty regular price = no discount.
  const [values, setValues] = useState<Record<string, string>>(
    Object.fromEntries(plans.flatMap((p) => [[p.id, String(p.price)], [`${p.id}_list`, p.listPrice ? String(p.listPrice) : ""]])),
  );
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<{ tone: "ok" | "error"; text: string } | null>(null);

  const entry = (id: PlanId): PriceInput => {
    const list = values[`${id}_list`].trim();
    return { price: Number(values[id]), listPrice: list === "" ? null : Number(list) };
  };

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    setMessage(null);
    // Only this form's plans are sent, so saving Neo prices leaves StepStack prices alone and the other way round.
    const prices: Prices = Object.fromEntries(plans.map((p) => [p.id, entry(p.id)]));
    startTransition(async () => {
      const result = await save(prices).catch(() => ({ ok: false as const, error: "Could not reach the server." }));
      setMessage(result.ok ? { tone: "ok", text: "Saved. New checkouts use these prices now." } : { tone: "error", text: result.error });
    });
  };

  return (
    <form onSubmit={submit} className="max-w-xl space-y-6">
      {plans.map((plan) => {
        const fallback = premiumPlans.find((p) => p.id === plan.id)!.defaultPrice;
        const off = discountPercent(entry(plan.id));
        return (
          <fieldset key={plan.id} className="space-y-3 rounded-2xl border border-border p-5">
            <legend className="label-mono px-1">{plan.name}</legend>
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Price charged (₹)" hint={`Starting price was ${formatRupees(fallback)}.`}>
                <Input
                  type="number"
                  inputMode="numeric"
                  min={MIN_PRICE}
                  max={MAX_PRICE}
                  step={1}
                  required
                  value={values[plan.id]}
                  onChange={(e) => setValues((v) => ({ ...v, [plan.id]: e.target.value }))}
                />
              </Field>
              <Field label="Regular price (₹)" hint={off ? `Buyers see ${off}% off.` : "Shown struck through. Empty = no discount."}>
                <Input
                  type="number"
                  inputMode="numeric"
                  min={MIN_PRICE}
                  max={MAX_PRICE}
                  step={1}
                  placeholder="No discount"
                  value={values[`${plan.id}_list`]}
                  onChange={(e) => setValues((v) => ({ ...v, [`${plan.id}_list`]: e.target.value }))}
                />
              </Field>
            </div>
          </fieldset>
        );
      })}
      <div className="flex flex-wrap items-center gap-4">
        <Button type="submit" disabled={pending}>
          {pending ? "Saving…" : "Save prices"}
        </Button>
        {message && (
          <p role={message.tone === "error" ? "alert" : "status"} className={message.tone === "error" ? "text-sm text-danger" : "text-sm text-ok"}>
            {message.text}
          </p>
        )}
      </div>
    </form>
  );
}
