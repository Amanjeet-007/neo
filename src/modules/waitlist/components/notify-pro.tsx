"use client";

import { Check } from "lucide-react";
import { useActionState, useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/field";
import { joinWaitlistAction } from "../waitlist.actions";

/** "Pro is planned" box. Collects emails to measure interest before building payments. */
export function NotifyPro({ source }: { source: string }) {
  const [result, action, pending] = useActionState(joinWaitlistAction, null);
  // Controlled, so a failed attempt does not wipe what was typed.
  const [email, setEmail] = useState("");
  const id = useId();

  return (
    <section className="rounded-3xl border border-accent/40 bg-accent-soft/30 p-6 sm:p-8">
      <p className="label-mono">
        <span className="text-accent">●</span> Premium · opening soon
      </p>
      <h2 className="mt-3 text-2xl font-semibold tracking-tight">Want every course and its projects?</h2>
      <p className="mt-2 max-w-xl text-muted">
        Premium opens every course and the project in each module. You pay once, with no subscription, and the price
        is shown when you open a Premium project. The lessons marked free stay free. Standalone step-by-step builds
        are separate and priced on their own.
      </p>

      {result?.ok ? (
        <p role="status" className="mt-5 flex items-center gap-2 font-medium text-ok">
          <Check size={18} /> Thanks. I will email you when Premium is ready.
        </p>
      ) : (
        <form action={action} className="mt-5 flex max-w-md flex-col gap-2 sm:flex-row">
          <label htmlFor={id} className="sr-only">
            Your email
          </label>
          <Input
            id={id}
            type="email"
            name="email"
            required
            maxLength={254}
            autoComplete="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <input type="hidden" name="source" value={source} />
          <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />
          <Button type="submit" disabled={pending} className="shrink-0">
            {pending ? "Saving…" : "Notify me"}
          </Button>
        </form>
      )}
      {result && !result.ok && (
        <p role="alert" className="mt-2 text-sm text-danger">
          {result.error}
        </p>
      )}
      <p className="mt-3 text-xs text-muted">Your email is only used to tell you about Premium.</p>
    </section>
  );
}
