"use client";

import { useAuth } from "@clerk/nextjs";
import { useEffect, useState } from "react";

/**
 * True when the signed-in person already has Premium access (they paid, or they are the admin),
 * so pages can hide "Get Premium" prompts. Asked from the browser so the page itself stays cacheable.
 * This only controls what is shown: the Premium lesson route checks access on the server.
 */
export function usePremiumAccess(): boolean {
  const { userId } = useAuth();
  // Remember which user it was granted to, so signing out hides it at once.
  const [grantedTo, setGrantedTo] = useState<string | null>(null);

  useEffect(() => {
    if (!userId) return;
    let current = true;
    fetch("/api/viewer")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (current && data?.hasPremium) setGrantedTo(userId);
      })
      .catch(() => {}); // no access shown is the safe result
    return () => {
      current = false;
    };
  }, [userId]);

  return Boolean(userId) && grantedTo === userId;
}
