"use client";

import { RefreshCw } from "lucide-react";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import type { ActionResult } from "@/lib/action-result";

/** Copies every account from Clerk into the database. Needed once for people who signed up earlier. */
export function SyncUsersButton({ sync }: { sync: () => Promise<ActionResult<{ count: number }>> }) {
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<{ tone: "ok" | "error"; text: string } | null>(null);

  const run = () => {
    setMessage(null);
    startTransition(async () => {
      const result = await sync().catch(() => ({ ok: false as const, error: "Could not reach the server." }));
      setMessage(
        result.ok
          ? { tone: "ok", text: `Done. ${result.data.count} ${result.data.count === 1 ? "person" : "people"} synced.` }
          : { tone: "error", text: result.error },
      );
    });
  };

  return (
    <div className="flex flex-wrap items-center gap-3">
      <Button variant="secondary" size="sm" onClick={run} disabled={pending}>
        <RefreshCw size={13} className={pending ? "animate-spin" : undefined} /> {pending ? "Syncing…" : "Sync from Clerk"}
      </Button>
      {message && (
        <p role={message.tone === "error" ? "alert" : "status"} className={message.tone === "error" ? "text-sm text-danger" : "text-sm text-ok"}>
          {message.text}
        </p>
      )}
    </div>
  );
}
