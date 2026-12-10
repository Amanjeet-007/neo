"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { formatRupees, MAX_PRICE, MIN_PRICE, premiumPlans, type Plan } from "@/config/pricing";
import type { ActionResult } from "@/lib/action-result";

type Prices = { year: number; lifetime: number };

/** Admin → Pricing: one box per plan. The new price applies to the next checkout. */
export function PricingForm({ plans, save }: { plans: Plan[]; save: (prices: Prices) => Promise<ActionResult<null>> }) {
  // Kept as text while typing, so a half-typed number is not rewritten.
  const [values, setValues] = useState<Record<string, string>>(Object.fromEntries(plans.map((p) => [p.id, String(p.price)])));
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<{ tone: "ok" | "error"; text: string } | null>(null);

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    setMessage(null);
    const year = Number(values.year);
    const lifetime = Number(values.lifetime);
    startTransition(async () => {
      const result = await save({ year, lifetime }).catch(() => ({ ok: false as const, error: "Could not reach the server." }));
      setMessage(result.ok ? { tone: "ok", text: "Saved. New checkouts use these prices now." } : { tone: "error", text: result.error });
    });
  };

  return (
    <form onSubmit={submit} className="max-w-xl space-y-6">
      <div className="grid gap-5 sm:grid-cols-2">
        {plans.map((plan) => {
          const fallback = premiumPlans.find((p) => p.id === plan.id)!.defaultPrice;
          return (
            <Field key={plan.id} label={`${plan.name} (₹)`} hint={`Starting price was ${formatRupees(fallback)}.`}>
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
          );
        })}
      </div>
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
