import type { Metadata } from "next";
import Link from "next/link";
import { Container } from "@/components/ui/container";
import { getRazorpayEnv } from "@/config/env";
import { pageSeo } from "@/config/seo";
import { authService } from "@/modules/auth/auth.service";
import { getPlans } from "@/modules/billing/billing.pricing";
import { PremiumPlans } from "@/modules/billing/components/premium-plans";

export const metadata: Metadata = pageSeo({
  title: "Pricing",
  description: "Neo Premium: every course and its projects, for one payment. No subscription.",
  path: "/pricing",
});

export default async function PricingPage() {
  const billingOn = getRazorpayEnv() !== null;
  const [plans, viewer] = await Promise.all([getPlans(), authService.getViewer()]);

  return (
    <Container className="max-w-3xl py-14 sm:py-20">
      <p className="font-pixel text-sm text-accent">pricing</p>
      <h1 className="mt-2 text-4xl font-semibold tracking-tight">Neo Premium</h1>
      <p className="mt-3 text-lg text-muted">
        Most lessons on Neo are free. Premium opens every course, including the project that closes each module. You pay once:
        there is no subscription and no automatic renewal.
      </p>

      <div className="mt-10">
        <PremiumPlans plans={plans} enabled={billingOn} signedIn={viewer !== null} returnTo="/pricing" />
      </div>

      <ul className="mt-10 list-disc space-y-2 pl-5 text-sm text-muted">
        <li>Prices are in Indian Rupees (INR) and include any taxes that apply.</li>
        <li>
          Cards from outside India are accepted; your bank converts the INR amount to your currency.
        </li>
        <li>Access is added to your account right after payment. Nothing is shipped.</li>
        <li>
          Standalone step-by-step builds and premium features of apps and extensions are priced on their own pages under{" "}
          <Link href="/projects" className="text-accent underline">Projects</Link>.
        </li>
        <li>
          Digital products are not refundable, except for a double payment. See the{" "}
          <Link href="/refund" className="text-accent underline">Refund Policy</Link> and{" "}
          <Link href="/terms" className="text-accent underline">Terms</Link>.
        </li>
      </ul>
    </Container>
  );
}
