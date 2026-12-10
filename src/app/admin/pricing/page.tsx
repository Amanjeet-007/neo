import type { Metadata } from "next";
import { setPlanPricesAction } from "@/modules/billing/billing.actions";
import { getPlans } from "@/modules/billing/billing.pricing";
import { PricingForm } from "@/modules/billing/components/pricing-form";

export const metadata: Metadata = { title: "Pricing · Admin" };

export default async function AdminPricingPage() {
  const [neoPlans, stepstackPlans] = await Promise.all([getPlans("neo"), getPlans("stepstack")]);
  return (
    <>
      <div className="mt-2 mb-8">
        <h1 className="text-3xl font-semibold tracking-tight">Pricing</h1>
        <p className="mt-1 max-w-xl text-sm text-muted">
          What Premium costs, in whole rupees. A new price applies to the next checkout straight away. People who already
          paid keep what they paid and their access. Razorpay takes at least ₹1.
        </p>
      </div>

      <section aria-labelledby="neo-prices">
        <h2 id="neo-prices" className="mb-4 text-xl font-semibold tracking-tight">
          Neo Premium
        </h2>
        <PricingForm plans={neoPlans} save={setPlanPricesAction} />
      </section>

      <section aria-labelledby="stepstack-prices" className="mt-12">
        <h2 id="stepstack-prices" className="text-xl font-semibold tracking-tight">
          StepStack Premium
        </h2>
        <p className="mt-1 mb-4 max-w-xl text-sm text-muted">
          The Chrome extension, sold on /stepstack/premium. Neo Lifetime owners also get 30 days of StepStack Premium.
        </p>
        <PricingForm plans={stepstackPlans} save={setPlanPricesAction} />
      </section>
    </>
  );
}
