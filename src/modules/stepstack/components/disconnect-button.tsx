"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import type { ActionResult } from "@/lib/action-result";

/** Profile → StepStack: signs every browser out of StepStack. Asks first, since it cannot be undone. */
export function DisconnectStepstackButton({ disconnect }: { disconnect: () => Promise<ActionResult<null>> }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const run = () => {
    if (!window.confirm("Sign out of StepStack on every browser? Your roadmaps stay in each browser.")) return;
    setError(null);
    startTransition(async () => {
      const result = await disconnect().catch(() => ({ ok: false as const, error: "Could not reach the server." }));
      if (!result.ok) setError(result.error);
    });
  };

  return (
    <div className="flex flex-wrap items-center gap-3">
      <Button variant="danger" size="sm" onClick={run} disabled={pending}>
        {pending ? "Disconnecting…" : "Disconnect all browsers"}
      </Button>
      {error && (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
