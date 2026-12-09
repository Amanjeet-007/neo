"use client";

import { useSyncExternalStore } from "react";
import { timeAgo } from "@/lib/utils";

const subscribe = () => () => {};

/** "5m ago", worked out in the browser: a cached page would otherwise show an old answer. */
export function TimeAgo({ iso, className }: { iso: string; className?: string }) {
  const text = useSyncExternalStore(
    subscribe,
    () => timeAgo(iso),
    () => iso.slice(0, 10),
  );
  return (
    <time dateTime={iso} className={className}>
      {text}
    </time>
  );
}
