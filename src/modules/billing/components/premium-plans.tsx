"use client";

import { Check } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button, ButtonLink } from "@/components/ui/button";
import { discountPercent, formatDollars, formatRupees, type Plan, type PlanId } from "@/config/pricing";
import { confirmPaymentAction, startCheckoutAction } from "../billing.actions";
import type { CheckoutOrder } from "../billing.types";

type RazorpayResponse = { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string };
type RazorpayInstance = { open(): void; on(event: "payment.failed", cb: (r: { error: { description?: string } }) => void): void };
declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => RazorpayInstance;
  }
}

/** Razorpay's checkout script, loaded the first time someone presses Buy. */
function loadCheckoutScript(): Promise<boolean> {
  if (window.Razorpay) return Promise.resolve(true);
  return new Promise((resolve) => {
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

/**
 * The plans with their Buy buttons. `plans` carries the prices in force now (see getPlans).
 * `enabled` is false until the Razorpay keys are set: the buttons then say "Opening soon".
 */
export function PremiumPlans({
  plans,
  enabled,
  signedIn,
  returnTo,
  defaultIntl = false,
  description = "One-time payment. Every course and its projects.",
  successText = "Payment received. Opening your lesson…",
}: {
  plans: Plan[];
  enabled: boolean;
  signedIn: boolean;
  returnTo: string;
  /** Show the international ($) price by default: set from the visitor's country, where known. */
  defaultIntl?: boolean;
  /** The line under the plan name in the Razorpay window. */
  description?: string;
  /** Shown after the payment is confirmed, while the page reloads. */
  successText?: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState<PlanId | null>(null);
  const [message, setMessage] = useState<{ tone: "error" | "ok"; text: string } | null>(null);
  const hasIntl = plans.some((p) => p.intlUsdPrice !== null);
  const [intl, setIntl] = useState(defaultIntl && hasIntl);

  async function buy(planId: PlanId) {
    setMessage(null);
    setBusy(planId);
    try {
      const started = await startCheckoutAction(planId, intl);
      if (!started.ok) return setMessage({ tone: "error", text: started.error });
      if (!(await loadCheckoutScript()) || !window.Razorpay) {
        return setMessage({ tone: "error", text: "Could not load the payment window. Check your connection and try again." });
      }
      open(started.data);
    } finally {
      setBusy(null);
    }
  }

  function open(order: CheckoutOrder) {
    const checkout = new window.Razorpay!({
      key: order.keyId,
      amount: order.amount,
      currency: order.currency,
      order_id: order.orderId,
      name: order.planName,
      description,
      handler: async (response: RazorpayResponse) => {
        const confirmed = await confirmPaymentAction(response);
        if (confirmed.ok) {
          setMessage({ tone: "ok", text: successText });
          router.refresh(); // the page now sees the purchase and shows the lesson
        } else {
          setMessage({
            tone: "error",
            text: `${confirmed.error} If money was taken, it will unlock within a few minutes, or contact me with your payment id: ${response.razorpay_payment_id}.`,
          });
        }
      },
      theme: { color: "#ff4f1a" },
    });
    checkout.on("payment.failed", (r) =>
      setMessage({ tone: "error", text: r.error.description || "The payment failed. You have not been charged." }),
    );
    checkout.open();
  }

  return (
    <div>
      {hasIntl && (
        <div className="mb-5 inline-flex rounded-full border border-border p-1 text-sm">
          <button
            type="button"
            onClick={() => setIntl(false)}
            className={`rounded-full px-3 py-1 transition ${!intl ? "bg-accent text-accent-fg" : "text-muted hover:text-fg"}`}
          >
            🇮🇳 India (₹)
          </button>
          <button
            type="button"
            onClick={() => setIntl(true)}
            className={`rounded-full px-3 py-1 transition ${intl ? "bg-accent text-accent-fg" : "text-muted hover:text-fg"}`}
          >
            🌍 International ($)
          </button>
        </div>
      )}
      <div className={plans.length > 2 ? "grid gap-4 sm:grid-cols-2 lg:grid-cols-3" : "grid gap-4 sm:grid-cols-2"}>
        {plans.map((plan) => {
          const showIntl = intl && plan.intlUsdPrice !== null;
          return (
            <div
              key={plan.id}
              className={
                plan.months === null
                  ? "flex flex-col rounded-2xl border border-accent/50 bg-accent-soft/30 p-5"
                  : "flex flex-col rounded-2xl border border-border p-5"
              }
            >
              <div className="flex items-center justify-between gap-2">
                <p className="label-mono">{plan.name}</p>
                {!showIntl && discountPercent(plan) && (
                  <span className="rounded-full bg-ok/15 px-2 py-0.5 text-xs font-medium text-ok">{discountPercent(plan)}% off</span>
                )}
              </div>
              {showIntl ? (
                <p className="mt-2 flex items-baseline gap-2">
                  <span className="text-3xl font-semibold tracking-tight">{formatDollars(plan.intlUsdPrice!)}</span>
                  {plan.intlPrice && <span className="text-xs text-muted">≈ {formatRupees(plan.intlPrice)}, charged in USD</span>}
                </p>
              ) : (
                <p className="mt-2 flex items-baseline gap-2">
                  <span className="text-3xl font-semibold tracking-tight">{formatRupees(plan.price)}</span>
                  {discountPercent(plan) && plan.listPrice && (
                    <s className="text-base text-muted" aria-label={`Regular price ${formatRupees(plan.listPrice)}`}>
                      {formatRupees(plan.listPrice)}
                    </s>
                  )}
                </p>
              )}
              <p className="mt-2 flex items-start gap-2 text-sm text-muted">
                <Check size={15} className="mt-0.5 shrink-0 text-ok" /> {plan.note}
              </p>
              <div className="mt-5 flex-1 content-end">
                {!enabled ? (
                  <Button variant="secondary" disabled className="w-full">
                    Opening soon
                  </Button>
                ) : !signedIn ? (
                  <ButtonLink
                    href={`/sign-in?redirect_url=${encodeURIComponent(returnTo)}`}
                    variant={plan.months === null ? "primary" : "secondary"}
                    className="w-full"
                  >
                    Sign in to buy
                  </ButtonLink>
                ) : (
                  <Button
                    onClick={() => buy(plan.id)}
                    disabled={busy !== null}
                    variant={plan.months === null ? "primary" : "secondary"}
                    className="w-full"
                  >
                    {busy === plan.id ? "Opening…" : `Buy ${plan.name}`}
                  </Button>
                )}
              </div>
            </div>
          );
        })}
      </div>
      {message && (
        <p role={message.tone === "error" ? "alert" : "status"} className={`mt-4 text-sm ${message.tone === "error" ? "text-danger" : "text-ok"}`}>
          {message.text}
        </p>
      )}
    </div>
  );
}
