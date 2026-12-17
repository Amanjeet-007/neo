import { Check, LayoutDashboard, Minus, MonitorDown, RefreshCw, Sparkles, UserRound } from "lucide-react";
import type { Metadata } from "next";
import { cookies } from "next/headers";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { formatRupees } from "@/config/pricing";
import { pageSeo } from "@/config/seo";
import { getPlans } from "@/modules/billing/billing.pricing";
import { LaunchOfferBanner } from "@/modules/stepstack/components/launch-offer-banner";
import { loadStepstackViewer, StepstackNextStep } from "@/modules/stepstack/components/stepstack-next-step";
import { STEPSTACK_FEATURES, STEPSTACK_STORE_URL } from "@/modules/stepstack/stepstack.features";
import { stepstackService } from "@/modules/stepstack/stepstack.service";

export const metadata: Metadata = pageSeo({
  title: "StepStack: Free vs Premium",
  description:
    "What StepStack gives you for free and what Premium adds: unlimited roadmaps, sync, flashcards, focus stats and a web dashboard you can install as an app.",
  path: "/stepstack",
});

const STORE_URL = STEPSTACK_STORE_URL;

export default async function StepstackPage() {
  const [plans, { status }, freemium, offer] = await Promise.all([
    getPlans("stepstack"),
    loadStepstackViewer(),
    stepstackService()
      .freemiumOn()
      .catch(() => true), // if the setting cannot be read, describe the paid plan as it normally is
    stepstackService().launchOffer(),
  ]);
  const monthly = plans.find((p) => p.months === 1) ?? plans[0];
  const invited = (await cookies()).has("ss_ref");

  return (
    <Container className="max-w-5xl py-14 sm:py-20">
      <p className="font-pixel text-sm text-accent">stepstack</p>
      <h1 className="mt-2 text-4xl font-semibold tracking-tight">Free or Premium: what you get</h1>
      <p className="mt-3 max-w-2xl text-lg text-muted">
        StepStack keeps your notes, to-do list and study roadmaps in Chrome&apos;s side panel. The free plan is yours to keep.
        Premium adds more roadmaps, sync and a web dashboard.
      </p>
      <div className="mt-6 flex flex-wrap gap-3">
        <a href={STORE_URL} target="_blank" rel="noopener noreferrer" className="inline-flex">
          <span className="inline-flex h-10 items-center gap-2 rounded-full border border-border bg-surface px-4 text-sm font-medium transition hover:border-fg/40">
            Add StepStack to Chrome
          </span>
        </a>
        <ButtonLink href="/stepstack/dashboard" variant="secondary">
          <LayoutDashboard size={16} /> Open dashboard
        </ButtonLink>
      </div>

      <div className="mt-8 space-y-4">
        {invited && status === null && (
          <p role="status" className="rounded-2xl border border-ok/40 bg-ok/10 px-5 py-4 text-sm">
            <span className="font-medium">A friend invited you.</span> Add StepStack to Chrome, then log in with Neo in{" "}
            <b>Account</b>: you both get 30 days of Premium.
          </p>
        )}
        <LaunchOfferBanner offer={offer} alreadyClaimed={status?.entitlement.source === "launch_offer"} />
        <StepstackNextStep redirectTo="/stepstack" />
      </div>

      {!freemium && (
        <p role="status" className="mt-8 rounded-2xl border border-ok/40 bg-ok/10 px-5 py-4 text-sm">
          <span className="font-medium">Launch offer:</span> every feature below is free for everyone right now, including sync
          and the dashboard. When this ends, the free plan keeps everything in its card.
        </p>
      )}

      <section aria-label="Plans" className="mt-10 grid grid-cols-[minmax(0,1fr)] gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <PlanCard
          name="Free"
          price={formatRupees(0)}
          per="forever"
          blurb="Everything you need to study every day. No account needed."
          plan="free"
          current={status !== null && !status.premium}
          cta={
            <a
              href={STORE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-10 w-full items-center justify-center rounded-full border border-border bg-surface text-sm font-medium transition hover:border-fg/40"
            >
              Add to Chrome, it&apos;s free
            </a>
          }
        />
        <PlanCard
          name="Premium"
          price={monthly ? formatRupees(monthly.price) : "₹99"}
          per="a month"
          blurb="Everything in Free, plus more roadmaps, sync and your web dashboard. Paid once, with no auto-renewal."
          plan="premium"
          current={status?.premium ?? false}
          cta={
            status?.premium ? (
              <ButtonLink href="/stepstack/dashboard" className="w-full">
                <LayoutDashboard size={16} /> Open your dashboard
              </ButtonLink>
            ) : (
              <ButtonLink href="/stepstack/premium" className="w-full">
                <Sparkles size={16} /> Get Premium
              </ButtonLink>
            )
          }
        />
      </section>
      <p className="mt-4 text-sm text-muted">
        Longer plans cost less per month: 3 months, 6 months, 1 year and Lifetime are on the{" "}
        <Link href="/stepstack/premium" className="text-accent underline">Premium page</Link>.
      </p>

      <section aria-labelledby="dashboard-heading" className="mt-16 rounded-3xl border border-border bg-surface p-6 sm:p-8">
        <p className="font-pixel text-sm text-accent">dashboard</p>
        <h2 id="dashboard-heading" className="mt-2 text-2xl font-semibold tracking-tight">
          Your tasks and next topics, away from Chrome
        </h2>
        <p className="mt-2 max-w-2xl text-muted">
          Connect StepStack to your Neo account and your to-do list, what is due today and the next topics of each roadmap
          show up on your dashboard. Open it on your phone or any computer, or install it as an app.
        </p>
        <ol className="mt-6 grid gap-4 sm:grid-cols-3">
          <ConnectStep n={1} icon={<UserRound size={18} />} title="Log in with Neo">
            In StepStack, open <b>Account</b> and press <b>Login with Neo</b>.
          </ConnectStep>
          <ConnectStep n={2} icon={<RefreshCw size={18} />} title="Sync">
            Press <b>Sync now</b> in Account. StepStack then syncs by itself as you study.
          </ConnectStep>
          <ConnectStep n={3} icon={<MonitorDown size={18} />} title="Open or install">
            Open the dashboard and press <b>Install app</b> to keep it on your phone or desktop.
          </ConnectStep>
        </ol>
        <ButtonLink href="/stepstack/dashboard" className="mt-6">
          <LayoutDashboard size={16} /> Open my dashboard
        </ButtonLink>
      </section>
    </Container>
  );
}

function PlanCard({
  name,
  price,
  per,
  blurb,
  plan,
  cta,
  current = false,
}: {
  name: string;
  price: string;
  per: string;
  blurb: string;
  plan: "free" | "premium";
  cta: React.ReactNode;
  /** This is the signed-in person's plan. */
  current?: boolean;
}) {
  const premium = plan === "premium";
  return (
    <div
      className={
        premium
          ? "relative flex flex-col rounded-3xl border-2 border-accent bg-surface p-6 shadow-sm sm:p-8"
          : "relative flex flex-col rounded-3xl border border-border bg-surface p-6 sm:p-8"
      }
    >
      {(premium || current) && (
        <Badge tone={current ? "ok" : "accent"} className="absolute -top-3 right-6 bg-surface">
          {current ? "Your plan" : "Most features"}
        </Badge>
      )}
      <h3 className="text-lg font-semibold">{name}</h3>
      <p className="mt-3">
        {premium && <span className="mr-1 text-sm text-muted">from</span>}
        <span className="text-4xl font-semibold tracking-tight">{price}</span>
        <span className="ml-1 text-sm text-muted">{per}</span>
      </p>
      <p className="mt-2 text-sm text-muted">{blurb}</p>
      <div className="mt-6">{cta}</div>
      <ul className="mt-6 space-y-3 border-t border-border pt-6 text-sm">
        {STEPSTACK_FEATURES.map((f) => {
          const label = premium ? (f.premium ?? f.label) : typeof f.free === "string" ? f.free : f.label;
          const has = premium || f.free !== false;
          return (
            <li key={f.label} className={has ? "flex items-start gap-2.5" : "flex items-start gap-2.5 text-muted/70"}>
              {has ? (
                <Check size={16} className="mt-0.5 shrink-0 text-ok" aria-hidden />
              ) : (
                <Minus size={16} className="mt-0.5 shrink-0" aria-hidden />
              )}
              <span className={has ? undefined : "line-through decoration-muted/40"}>
                <span className="sr-only">{has ? "Included: " : "Not included: "}</span>
                {label}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function ConnectStep({ n, icon, title, children }: { n: number; icon: React.ReactNode; title: string; children: React.ReactNode }) {
  return (
    <li className="rounded-2xl border border-border bg-bg p-4">
      <div className="flex items-center gap-2">
        <span className="grid h-8 w-8 place-items-center rounded-full bg-accent-soft text-accent">{icon}</span>
        <span className="font-mono text-xs text-muted">STEP {n}</span>
      </div>
      <p className="mt-3 font-medium">{title}</p>
      <p className="mt-1 text-sm text-muted">{children}</p>
    </li>
  );
}
