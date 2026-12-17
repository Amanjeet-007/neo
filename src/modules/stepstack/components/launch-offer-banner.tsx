import { Gift } from "lucide-react";
import { formatRupees } from "@/config/pricing";
import { STEPSTACK_STORE_URL } from "../stepstack.features";
import type { LaunchOffer } from "../stepstack.types";

/** "Lifetime", "1 year", "90 days". */
export function durationText(days: number | null): string {
  if (days === null) return "Lifetime";
  return days % 365 === 0 ? `${days / 365} year${days === 365 ? "" : "s"}` : `${days} days`;
}

/**
 * "First 100 users get Premium free", with how many spots are left. Hidden when the spots are gone, when
 * the count cannot be read, or when this person already has one (their plan line says so).
 */
export function LaunchOfferBanner({ offer, alreadyClaimed = false }: { offer: LaunchOffer | null; alreadyClaimed?: boolean }) {
  if (!offer || !offer.open || alreadyClaimed) return null;
  const pct = Math.round((offer.claimed / offer.limit) * 100);
  const how = durationText(offer.days);

  return (
    <section
      aria-label="Launch offer"
      className="rounded-3xl border-2 border-accent bg-accent-soft/40 p-5 sm:flex sm:items-center sm:justify-between sm:gap-6 sm:p-6"
    >
      <div className="min-w-0 flex-1">
        <p className="inline-flex items-center gap-2 font-pixel text-sm text-accent">
          <Gift size={16} aria-hidden /> launch offer
        </p>
        <h2 className="mt-1 text-xl font-semibold tracking-tight">Grab your free Premium: {how} on us</h2>
        <p className="mt-1 text-sm text-muted">
          The first {offer.limit} people to log in to StepStack with Neo get Premium free. In StepStack open <b>Account</b>{" "}
          and press <b>Login with Neo</b>. Don&apos;t have it?{" "}
          <a href={STEPSTACK_STORE_URL} target="_blank" rel="noopener noreferrer" className="text-accent underline">
            Add it to Chrome
          </a>
          .
        </p>
        <div
          role="progressbar"
          aria-label="Spots taken"
          aria-valuemin={0}
          aria-valuemax={offer.limit}
          aria-valuenow={offer.claimed}
          className="mt-4 h-2 w-full overflow-hidden rounded-full bg-border"
        >
          <div className="h-full rounded-full bg-accent" style={{ width: `${pct}%` }} />
        </div>
      </div>
      <p className="mt-4 shrink-0 text-center sm:mt-0" role="status">
        <span className="block text-5xl font-semibold tabular-nums tracking-tight text-accent">{offer.left}</span>
        <span className="text-sm text-muted">of {offer.limit} spots left</span>
      </p>
    </section>
  );
}

/**
 * The free plan at the top of the plans list: what it gives, what it would cost, and how many of the
 * spots are taken (real numbers: "2/100 claimed"). Hidden when the spots are gone.
 */
export function LaunchPlanCard({
  offer,
  alreadyClaimed = false,
  regularPrice = null,
}: {
  offer: LaunchOffer | null;
  alreadyClaimed?: boolean;
  /** What the same time costs normally, shown struck through. */
  regularPrice?: number | null;
}) {
  if (!offer || !offer.open || alreadyClaimed) return null;
  const pct = Math.round((offer.claimed / offer.limit) * 100);
  return (
    <div className="mb-4 flex flex-col gap-4 rounded-2xl border-2 border-accent bg-accent-soft/30 p-5 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <p className="label-mono">First {offer.limit} users</p>
          <span className="rounded-full bg-ok/15 px-2 py-0.5 text-xs font-medium text-ok">100% off</span>
        </div>
        <p className="mt-2 flex items-baseline gap-2">
          <span className="text-3xl font-semibold tracking-tight">{formatRupees(0)}</span>
          {regularPrice ? <s className="text-base text-muted">{formatRupees(regularPrice)}</s> : null}
          <span className="text-sm text-muted">{durationText(offer.days)} Premium</span>
        </p>
        <p className="mt-2 text-sm text-muted">
          Log in to StepStack with Neo to claim it.
        </p>
        <div className="mt-3 flex items-center gap-3">
          <div
            role="progressbar"
            aria-label="Spots claimed"
            aria-valuemin={0}
            aria-valuemax={offer.limit}
            aria-valuenow={offer.claimed}
            className="h-2 flex-1 overflow-hidden rounded-full bg-border"
          >
            <div className="h-full rounded-full bg-accent" style={{ width: `${pct}%` }} />
          </div>
          <span role="status" className="shrink-0 text-sm font-medium tabular-nums">
            {offer.claimed}/{offer.limit} claimed
          </span>
        </div>
      </div>
      <a
        href={STEPSTACK_STORE_URL}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex h-10 shrink-0 items-center justify-center rounded-full bg-accent px-5 text-sm font-medium text-white transition hover:opacity-90"
      >
        Claim free Premium
      </a>
    </div>
  );
}
