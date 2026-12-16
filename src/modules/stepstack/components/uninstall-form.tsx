"use client";

import { Check } from "lucide-react";
import { useActionState, useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, Textarea } from "@/components/ui/field";
import { sendUninstallFeedbackAction } from "../stepstack.feedback.actions";
import { UNINSTALL_REASONS } from "../stepstack.feedback.types";

export function UninstallForm({ version }: { version: string }) {
  const [result, action, pending] = useActionState(sendUninstallFeedbackAction, null);
  // Controlled, so a failed attempt does not wipe what was chosen or typed.
  const [reason, setReason] = useState("");
  const [comment, setComment] = useState("");

  if (result?.ok) {
    return (
      <p role="status" className="mt-6 flex items-center gap-2 font-medium text-ok">
        <Check size={18} /> Thank you. This helps make StepStack better.
      </p>
    );
  }

  return (
    <form action={action} className="mt-6 flex flex-col gap-5">
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-sm font-medium">Why did you remove it?</legend>
        {Object.entries(UNINSTALL_REASONS).map(([key, label]) => (
          <label key={key} className="flex items-center gap-3 text-sm">
            <input
              type="radio"
              name="reason"
              value={key}
              required
              checked={reason === key}
              onChange={() => setReason(key)}
              className="accent-accent"
            />
            {label}
          </label>
        ))}
      </fieldset>
      <Field label="Anything else? (optional)" hint="Please do not include passwords or personal details.">
        <Textarea name="comment" maxLength={1000} value={comment} onChange={(e) => setComment(e.target.value)} />
      </Field>
      <input type="hidden" name="version" value={version} />
      <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />
      {result && !result.ok && (
        <p role="alert" className="text-sm text-danger">
          {result.error}
        </p>
      )}
      <Button type="submit" disabled={pending}>
        {pending ? "Sending…" : "Send feedback"}
      </Button>
    </form>
  );
}
