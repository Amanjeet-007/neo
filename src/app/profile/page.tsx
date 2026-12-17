import { Crown, Mail, ShieldCheck, CalendarDays } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { formatMoney, planById } from "@/config/pricing";
import { authService } from "@/modules/auth/auth.service";
import { EditAccountButton } from "@/modules/auth/components/edit-account-button";
import { billingService } from "@/modules/billing/billing.service";
import type { PremiumStatus } from "@/modules/billing/billing.types";
import { LearnDashboard } from "@/modules/learn/components/learn-dashboard";
import { learnCatalog } from "@/modules/learn/learn.catalog";
import { DisconnectStepstackButton } from "@/modules/stepstack/components/disconnect-button";
import { disconnectStepstackAction } from "@/modules/stepstack/stepstack.actions";
import { stepstackService } from "@/modules/stepstack/stepstack.service";

export const metadata: Metadata = {
  title: "My profile",
  robots: { index: false, follow: false },
};

const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" });

/** Premium plan of this person, or null. A failed read shows as "no plan" instead of breaking the page. */
async function readPremium(userId: string): Promise<PremiumStatus | null> {
  try {
    return await billingService().premiumStatus(userId);
  } catch (e) {
    console.error("[profile] could not read purchases", e);
    return null;
  }
}

/** StepStack (the Chrome extension): its Premium and connected browsers. Hidden if it cannot be read. */
async function StepstackSection({ userId }: { userId: string }) {
  const status = await stepstackService()
    .profileStatus(userId)
    .catch((e: unknown) => {
      console.error("[profile] could not read StepStack", e);
      return null;
    });
  if (!status) return null;
  const { entitlement: e, devices } = status;
  const access =
    e.plan !== "pro"
      ? "Free plan."
      : e.source === "admin"
        ? "Premium (admin)."
        : `${e.source === "neo_bonus" ? "Premium, included with Neo Lifetime" : e.source === "launch_offer" ? "Premium, free with the launch offer" : e.source === "referral" ? "Premium, earned by inviting friends" : `Premium · ${planById(e.plan_id)?.name ?? "paid"}`}${
            e.lifetime ? ". Lifetime access." : e.period_end ? `, until ${formatDate(e.period_end)}.` : "."
          }`;

  return (
    <section aria-labelledby="stepstack-heading" className="mt-6 rounded-3xl border border-border bg-surface p-5 sm:p-7">
      <h2 id="stepstack-heading" className="text-lg font-semibold tracking-tight">
        StepStack
      </h2>
      <p className="mt-2 text-muted">
        {access} {devices > 0 ? `Connected on ${devices} ${devices === 1 ? "browser" : "browsers"}.` : "Not connected to any browser."}
      </p>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        {e.plan !== "pro" && (
          <ButtonLink href="/stepstack/premium" size="sm">
            See StepStack Premium
          </ButtonLink>
        )}
        {devices > 0 && (
          <ButtonLink href="/stepstack/dashboard" size="sm" variant="secondary">
            Open dashboard
          </ButtonLink>
        )}
        {devices > 0 && <DisconnectStepstackButton disconnect={disconnectStepstackAction} />}
      </div>
    </section>
  );
}

export default async function ProfilePage() {
  const [viewer, profile] = await Promise.all([authService.getViewer(), authService.getProfile()]);
  if (!viewer || !profile) redirect("/sign-in?redirect_url=/profile");
  const premium = profile.isAdmin ? null : await readPremium(viewer.id);

  return (
    <Container className="max-w-5xl py-10 sm:py-14">
      <section className="flex flex-col gap-5 rounded-3xl border border-border bg-surface p-5 sm:flex-row sm:items-center sm:p-7">
        <div className="flex min-w-0 flex-1 items-center gap-4 sm:gap-5">
          {profile.image ? (
            <img src={profile.image} alt="" width={80} height={80} className="h-16 w-16 shrink-0 rounded-full border border-border object-cover sm:h-20 sm:w-20" />
          ) : (
            <span className="grid h-16 w-16 shrink-0 place-items-center rounded-full bg-accent-soft font-pixel text-2xl text-accent sm:h-20 sm:w-20 sm:text-3xl">
              {profile.name.slice(0, 1).toUpperCase()}
            </span>
          )}
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="min-w-0 text-2xl font-semibold tracking-tight break-words sm:text-3xl">{profile.name}</h1>
              {profile.isAdmin && (
                <Badge tone="accent">
                  <ShieldCheck size={11} /> Admin
                </Badge>
              )}
              {(premium || profile.isAdmin) && (
                <Badge tone="accent">
                  <Crown size={11} /> Premium
                </Badge>
              )}
            </div>
            <ul className="mt-2 space-y-1 text-sm text-muted">
              {profile.email && (
                <li className="flex items-center gap-2">
                  <Mail size={14} className="shrink-0" /> <span className="truncate">{profile.email}</span>
                </li>
              )}
              <li className="flex items-center gap-2">
                <CalendarDays size={14} className="shrink-0" /> Joined {formatDate(profile.joinedAt)}
              </li>
            </ul>
          </div>
        </div>
        <div className="sm:shrink-0">
          <EditAccountButton />
        </div>
      </section>

      <section aria-labelledby="plan-heading" className="mt-6 rounded-3xl border border-border bg-surface p-5 sm:p-7">
        <h2 id="plan-heading" className="text-lg font-semibold tracking-tight">
          Your plan
        </h2>
        {profile.isAdmin ? (
          <p className="mt-2 text-muted">You are the admin, so every course and project is open to you.</p>
        ) : premium ? (
          <div className="mt-2 space-y-1 text-muted">
            <p>
              <span className="font-medium text-fg">Premium · {planById(premium.plan)?.name ?? premium.plan}</span>
              {" "}({formatMoney(premium.amountPaise / 100, premium.currency)})
            </p>
            <p className="text-sm">
              {premium.expiresAt ? `Access until ${formatDate(premium.expiresAt)}.` : "Lifetime access. It does not expire."}
              {premium.paidAt && ` Paid on ${formatDate(premium.paidAt)}.`}
            </p>
          </div>
        ) : (
          <div className="mt-2 flex flex-wrap items-center justify-between gap-4">
            <p className="max-w-xl text-muted">
              You are on the free plan. Premium opens every course and the project in each module.
            </p>
            <ButtonLink href="/learn/ml" size="sm">
              Explore courses
            </ButtonLink>
          </div>
        )}
      </section>

      <StepstackSection userId={viewer.id} />

      <h2 id="learning" className="mt-12 mb-6 scroll-mt-24 text-2xl font-semibold tracking-tight">Your learning</h2>
      {/* Progress is read in the browser and synced to the account, so this part is the same for everyone. */}
      <LearnDashboard tracks={learnCatalog.tracks()} />

      <p className="mt-10 text-sm text-muted">
        Looking for something else? Go to <Link href="/learn" className="text-accent hover:underline">all courses</Link>.
      </p>
    </Container>
  );
}
