"use client";

import { useAuth } from "@clerk/nextjs";
import { useEffect, useSyncExternalStore } from "react";
import { syncLearnProgressAction } from "../learn.actions";
import { progressSync } from "./progress-store";

export type SyncStatus = "guest" | "syncing" | "synced" | "error";

let status: SyncStatus = "guest";
const statusListeners = new Set<() => void>();
function setStatus(next: SyncStatus) {
  if (next === status) return;
  status = next;
  statusListeners.forEach((l) => l());
}

/** Whether progress is saved to the account, for showing in the UI. */
export function useSyncStatus(): SyncStatus {
  return useSyncExternalStore(
    (l) => {
      statusListeners.add(l);
      return () => statusListeners.delete(l);
    },
    () => status,
    () => "guest",
  );
}

const DEBOUNCE_MS = 1500;

/**
 * Keeps this browser's progress and the signed-in account's progress in step.
 * - Sign in: the browser's copy (including guest progress) is merged into the account.
 * - While signed in: changes are uploaded shortly after they happen.
 * - Sign out: the account's copy is removed from this browser.
 * Renders nothing. Mounted once in the /learn layout.
 */
export function ProgressSync() {
  const { isLoaded, isSignedIn, userId } = useAuth();

  useEffect(() => {
    if (!isLoaded) return;
    if (!isSignedIn || !userId) {
      if (progressSync.owner()) progressSync.clear();
      setStatus("guest");
      return;
    }

    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let inFlight = false;
    let again = false;

    const push = async () => {
      clearTimeout(timer);
      timer = undefined;
      if (inFlight) {
        again = true;
        return;
      }
      inFlight = true;
      setStatus("syncing");
      // Never upload what another account left in this browser.
      const owner = progressSync.owner();
      const local = owner && owner !== userId ? null : progressSync.snapshot();
      const result = await syncLearnProgressAction(local).catch(() => null);
      inFlight = false;
      if (cancelled) return;
      if (result?.ok) {
        progressSync.absorb(result.data, userId);
        setStatus("synced");
      } else {
        // Progress stays in this browser; the next change retries.
        setStatus("error");
      }
      if (again) {
        again = false;
        void push();
      }
    };

    void push();
    const off = progressSync.onLocalChange(() => {
      clearTimeout(timer);
      timer = setTimeout(push, DEBOUNCE_MS);
    });
    const onHide = () => {
      if (document.visibilityState === "hidden" && timer) void push();
    };
    document.addEventListener("visibilitychange", onHide);

    return () => {
      // Leaving /learn with a change still waiting: send it now (the reply is not needed).
      if (timer) void push();
      cancelled = true;
      off();
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", onHide);
    };
  }, [isLoaded, isSignedIn, userId]);

  return null;
}
