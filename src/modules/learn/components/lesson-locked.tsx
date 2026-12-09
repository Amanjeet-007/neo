import { ArrowLeft, Check, Lock } from "lucide-react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { formatRupees, premiumPlans } from "@/config/pricing";
import { NotifyPro } from "@/modules/waitlist/components/notify-pro";
import type { LessonRef, Track } from "../learn.types";

/** What a visitor sees on a Premium lesson they cannot open. Shows no lesson text. */
export function LessonLocked({ track, lesson, signedIn }: { track: Track; lesson: LessonRef; signedIn: boolean }) {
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
          Premium opens every course and topic on Neo, including the hands-on project that closes each module. You pay
          once. There is no subscription.
        </p>
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          {premiumPlans.map((plan) => (
            <div
              key={plan.id}
              className={
                plan.id === "lifetime"
                  ? "rounded-2xl border border-accent/50 bg-accent-soft/30 p-5"
                  : "rounded-2xl border border-border p-5"
              }
            >
              <p className="label-mono">{plan.name}</p>
              <p className="mt-2 text-3xl font-semibold tracking-tight">{formatRupees(plan.price)}</p>
              <p className="mt-2 flex items-start gap-2 text-sm text-muted">
                <Check size={15} className="mt-0.5 shrink-0 text-ok" /> {plan.note}
              </p>
            </div>
          ))}
        </div>
        <p className="mt-5 text-sm text-muted">
          Payments open soon. Leave your email below and I will tell you the day it is ready.
        </p>
        {!signedIn && (
          <ButtonLink
            href={`/sign-in?redirect_url=/learn/${track.slug}/python/${lesson.slug}`}
            variant="secondary"
            className="mt-4"
          >
            Already have Premium? Sign in
          </ButtonLink>
        )}
      </section>

      <div className="mt-8">
        <NotifyPro source={`premium-${track.slug}`} />
      </div>
    </Container>
  );
}
