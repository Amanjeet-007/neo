import { ArrowLeft, Lock } from "lucide-react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Container } from "@/components/ui/container";
import { getRazorpayEnv } from "@/config/env";
import { getPlans } from "@/modules/billing/billing.pricing";
import { PremiumPlans } from "@/modules/billing/components/premium-plans";
import { NotifyPro } from "@/modules/waitlist/components/notify-pro";
import type { LessonRef, Track, VariantId } from "../learn.types";

/** What a visitor sees on a Premium lesson they cannot open. Shows no lesson text. */
export async function LessonLocked({
  track,
  lesson,
  variant,
  signedIn,
}: {
  track: Track;
  lesson: LessonRef;
  variant: VariantId;
  signedIn: boolean;
}) {
  const billingOn = getRazorpayEnv() !== null;
  const plans = billingOn ? await getPlans() : [];
  return (
    <Container className="max-w-3xl py-10 sm:py-14">
      <Link href={`/learn/${track.slug}`} className="mb-8 inline-flex items-center gap-1.5 text-sm text-muted hover:text-fg">
        <ArrowLeft size={14} /> {track.title}
      </Link>

      <div className="flex flex-wrap items-center gap-2">
        <Badge tone="accent">
          <Lock size={11} /> Premium
        </Badge>
        <span className="label-mono">
          Module {String(lesson.moduleIndex).padStart(2, "0")} · {lesson.module.title}
        </span>
      </div>
      <h1 className="mt-4 text-3xl font-semibold tracking-tight sm:text-4xl">{lesson.title}</h1>
      <p className="mt-3 text-lg text-muted">{lesson.summary}</p>

      <section className="mt-10 rounded-3xl border border-border bg-surface p-6 sm:p-8">
        <h2 className="text-xl font-semibold tracking-tight">Get Premium to open this project</h2>
        <p className="mt-2 text-muted">
          Premium opens every course on Neo, including the project that closes each module. You pay once. There is
          no subscription.
        </p>
        <p className="mt-2 text-sm text-muted">
          Premium covers the courses and the project in each module. Standalone step-by-step builds are separate and priced
          on their own.
        </p>
        <div className="mt-6">
          <PremiumPlans plans={plans} enabled={billingOn} signedIn={signedIn} returnTo={`/learn/${track.slug}/${variant}/${lesson.slug}`} />
        </div>
        {!billingOn && (
          <p className="mt-5 text-sm text-muted">
            Payments open soon. Leave your email below and I will tell you the day it is ready.
          </p>
        )}
      </section>

      {!billingOn && (
        <div className="mt-8">
          <NotifyPro source={`premium-${track.slug}`} />
        </div>
      )}
    </Container>
  );
}
