import type { Metadata } from "next";
import { setPlanPricesAction } from "@/modules/billing/billing.actions";
import { getPlans } from "@/modules/billing/billing.pricing";
import { PricingForm } from "@/modules/billing/components/pricing-form";

export const metadata: Metadata = { title: "Pricing · Admin" };

export default async function AdminPricingPage() {
  const plans = await getPlans();
  return (
    <>
      <div className="mt-2 mb-8">
        <h1 className="text-3xl font-semibold tracking-tight">Pricing</h1>
        <p className="mt-1 max-w-xl text-sm text-muted">
          What Premium costs, in whole rupees. A new price applies to the next checkout straight away. People who already
          paid keep what they paid and their access. Razorpay takes at least ₹1.
        </p>
      </div>
      <PricingForm plans={plans} save={setPlanPricesAction} />
    </>
  );
}
