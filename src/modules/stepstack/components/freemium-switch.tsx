"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import type { ActionResult } from "@/lib/action-result";

/** Admin → StepStack: the switch for the extension's free limits. Asks first, because it changes the extension for everyone. */
export function FreemiumSwitch({ on, save }: { on: boolean; save: (on: boolean) => Promise<ActionResult<null>> }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const flip = () => {
    const question = on
      ? "Turn the free limits off? Everyone gets every StepStack feature again."
      : "Turn the free limits on? Free users will need Premium for the Premium features.";
    if (!window.confirm(question)) return;
    setError(null);
    startTransition(async () => {
      const result = await save(!on).catch(() => ({ ok: false as const, error: "Could not reach the server." }));
      if (!result.ok) setError(result.error);
    });
  };

  return (
    <div className="flex flex-wrap items-center gap-3">
      <Button variant={on ? "danger" : "primary"} size="sm" onClick={flip} disabled={pending}>
        {pending ? "Saving…" : on ? "Turn free limits off" : "Turn free limits on"}
      </Button>
      {error && (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
