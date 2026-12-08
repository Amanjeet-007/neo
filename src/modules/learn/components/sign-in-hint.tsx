"use client";

import { Show, SignInButton } from "@clerk/nextjs";

/** Shown under a lesson to visitors who are not signed in. Decided in the browser. */
export function SignInHint() {
  return (
    <Show when="signed-out">
      <p className="text-sm text-muted">
        Your progress is saved in this browser.{" "}
        <SignInButton mode="modal">
          <button type="button" className="text-accent underline underline-offset-2">
            Sign in
          </button>
        </SignInButton>{" "}
        to keep it on every device.
      </p>
    </Show>
  );
}
