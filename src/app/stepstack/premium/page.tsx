import { Check, LayoutDashboard } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { getRazorpayEnv } from "@/config/env";
import { planById } from "@/config/pricing";
import { pageSeo } from "@/config/seo";
import { authService } from "@/modules/auth/auth.service";
import { getPlans } from "@/modules/billing/billing.pricing";
import { PremiumPlans } from "@/modules/billing/components/premium-plans";
import { LaunchPlanCard } from "@/modules/stepstack/components/launch-offer-banner";
import { PREMIUM_ONLY } from "@/modules/stepstack/stepstack.features";
import { NEO_LIFETIME_BONUS_DAYS } from "@/modules/stepstack/stepstack.entitlement";
import { stepstackService } from "@/modules/stepstack/stepstack.service";
import type { Entitlement } from "@/modules/stepstack/stepstack.types";

export const metadata: Metadata = pageSeo({
  title: "StepStack Premium",
  description: "StepStack Premium for the Chrome extension: from ₹99 a month, paid once. No subscription.",
  path: "/stepstack/premium",
});

/** What Premium adds in the extension (and the web dashboard). The list lives in stepstack.features.ts. */
const FEATURES = PREMIUM_ONLY;

export default async function StepstackPremiumPage() {
  const billingOn = getRazorpayEnv() !== null;
  const [plans, viewer, offer] = await Promise.all([
    getPlans("stepstack"),
    authService.getViewer(),
    stepstackService().launchOffer(),
  ]);
  const current = viewer ? await readEntitlement(viewer.id) : null;

  return (
    <Container className="max-w-4xl py-14 sm:py-20">
      <p className="font-pixel text-sm text-accent">stepstack</p>
      <h1 className="mt-2 text-4xl font-semibold tracking-tight">StepStack Premium</h1>
      <p className="mt-3 max-w-2xl text-lg text-muted">
        StepStack stays free to use, with or without an account. Premium adds the features below. You pay once for the time
        you choose: there is no subscription and no automatic renewal.
      </p>

      <ul className="mt-6 grid gap-2 sm:grid-cols-2">
        {FEATURES.map((f) => (
          <li key={f} className="flex items-start gap-2 text-sm">
            <Check size={16} className="mt-0.5 shrink-0 text-ok" /> {f}
          </li>
        ))}
      </ul>

      <p className="mt-4 text-sm">
        <Link href="/stepstack" className="text-accent underline">Compare Free and Premium</Link>
      </p>

      {current && <CurrentPlan entitlement={current} />}

      <div className="mt-10">
        <LaunchPlanCard
          offer={offer}
          alreadyClaimed={current?.source === "launch_offer"}
          regularPrice={plans.find((p) => p.months === 12)?.price ?? null}
        />
        <PremiumPlans
          plans={plans}
          enabled={billingOn}
          signedIn={viewer !== null}
          returnTo="/stepstack/premium"
          description="One-time payment. StepStack Premium."
          successText="Payment received. Premium is on: open your dashboard, and in StepStack press Refresh in Account."
        />
      </div>

      <ul className="mt-10 list-disc space-y-2 pl-5 text-sm text-muted">
        <li>
          Premium is added to your Neo account. In the extension, connect StepStack to the same Neo account to use it.
        </li>
        <li>Buying again before your plan ends adds the new time after it, so no paid day is lost.</li>
        <li>Neo Lifetime includes {NEO_LIFETIME_BONUS_DAYS} days of StepStack Premium, starting when you first connect StepStack.</li>
        <li>StepStack works offline and checks your Premium about once a week.</li>
        <li>Prices are in Indian Rupees (INR) and include any taxes that apply.</li>
        <li>
          Digital products are not refundable, except for a double payment. See the{" "}
          <Link href="/refund" className="text-accent underline">Refund Policy</Link> and{" "}
          <Link href="/terms" className="text-accent underline">Terms</Link>.
        </li>
      </ul>
    </Container>
  );
}

async function readEntitlement(userId: string): Promise<Entitlement | null> {
  try {
    return await stepstackService().entitlementFor(userId);
  } catch (e) {
    // The tables may not exist yet (migration 0007 not run). The page still sells.
    console.error("[stepstack] could not read the entitlement", e);
    return null;
  }
}

function CurrentPlan({ entitlement: e }: { entitlement: Entitlement }) {
  if (e.plan !== "pro") return null;
  const until = e.lifetime
    ? "for as long as StepStack runs"
    : e.period_end
      ? `until ${new Date(e.period_end).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}`
      : "";
  const why =
    e.source === "admin"
      ? "Admin"
      : e.source === "neo_bonus"
        ? "Included with Neo Lifetime"
        : e.source === "launch_offer"
          ? "Launch offer"
          : e.source === "referral"
            ? "Invite reward"
            : (planById(e.plan_id)?.name ?? "Premium");
  return (
    <div role="status" className="mt-8 flex flex-col gap-3 rounded-2xl border border-ok/40 bg-ok/10 px-5 py-4 text-sm sm:flex-row sm:items-center sm:justify-between">
      <p>
        <span className="font-medium">You have StepStack Premium</span> ({why}) {until}.
      </p>
      <ButtonLink href="/stepstack/dashboard" size="sm" className="self-start sm:self-auto">
        <LayoutDashboard size={14} /> Open dashboard
      </ButtonLink>
    </div>
  );
}
