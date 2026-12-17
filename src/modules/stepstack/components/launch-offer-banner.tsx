import { Gift } from "lucide-react";
import { STEPSTACK_STORE_URL } from "../stepstack.features";
import type { LaunchOffer } from "../stepstack.types";

/**
 * "First 100 users get Premium free", with how many spots are left. Hidden when the spots are gone, when
 * the count cannot be read, or when this person already has one (their plan line says so).
 */
export function LaunchOfferBanner({ offer, alreadyClaimed = false }: { offer: LaunchOffer | null; alreadyClaimed?: boolean }) {
  if (!offer || !offer.open || alreadyClaimed) return null;
  const pct = Math.round((offer.claimed / offer.limit) * 100);
  const years = offer.days % 365 === 0 ? `${offer.days / 365} year${offer.days === 365 ? "" : "s"}` : `${offer.days} days`;

  return (
    <section
      aria-label="Launch offer"
      className="rounded-3xl border-2 border-accent bg-accent-soft/40 p-5 sm:flex sm:items-center sm:justify-between sm:gap-6 sm:p-6"
    >
      <div className="min-w-0 flex-1">
        <p className="inline-flex items-center gap-2 font-pixel text-sm text-accent">
          <Gift size={16} aria-hidden /> launch offer
        </p>
        <h2 className="mt-1 text-xl font-semibold tracking-tight">Grab your free Premium: {years} on us</h2>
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
