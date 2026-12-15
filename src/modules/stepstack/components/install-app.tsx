"use client";

import { Check, MonitorDown, Share } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";

/** Chrome / Edge / Android fire this when the page can be installed. Not in TypeScript's DOM types yet. */
type InstallPromptEvent = Event & { prompt(): Promise<void>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }> };

type Mode = "unknown" | "ready" | "ios" | "installed" | "manual";

const SW_URL = "/stepstack/sw.js";
const SCOPE = "/stepstack/dashboard";

/**
 * "Install app" for the StepStack dashboard. Registers the small service worker (offline notice only,
 * it caches nothing), then offers the browser's own install prompt where there is one, or the steps for
 * Safari on iPhone and iPad, which has no prompt.
 */
export function InstallApp() {
  const [mode, setMode] = useState<Mode>("unknown");
  const [prompt, setPrompt] = useState<InstallPromptEvent | null>(null);

  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register(SW_URL, { scope: SCOPE }).catch(() => {});
    }
    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (navigator as Navigator & { standalone?: boolean }).standalone === true;
    const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

    const onPrompt = (e: Event) => {
      e.preventDefault(); // keep the browser's mini-bar away: the button below opens the prompt
      setPrompt(e as InstallPromptEvent);
      setMode("ready");
    };
    const onInstalled = () => {
      setPrompt(null);
      setMode("installed");
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);

    // Decided after the first paint, so the server and the browser render the same thing first.
    const t = window.setTimeout(() => {
      setMode((m) => (m !== "unknown" ? m : standalone ? "installed" : ios ? "ios" : "manual"));
    }, 0);

    return () => {
      window.clearTimeout(t);
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  async function install() {
    if (!prompt) return;
    await prompt.prompt();
    const { outcome } = await prompt.userChoice;
    setPrompt(null);
    setMode(outcome === "accepted" ? "installed" : "manual");
  }

  return (
    <section aria-labelledby="install-heading" className="rounded-3xl border border-border bg-surface p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0">
          <h2 id="install-heading" className="flex items-center gap-2 text-lg font-semibold tracking-tight">
            <MonitorDown size={18} className="text-accent" /> Install the dashboard
          </h2>
          <p className="mt-1 text-sm text-muted">
            {mode === "installed"
              ? "Installed. Open StepStack Dashboard from your home screen or app list."
              : "Keep your tasks one tap away: it opens in its own window, like an app."}
          </p>
        </div>
        {mode === "ready" && (
          <Button onClick={install}>
            <MonitorDown size={16} /> Install app
          </Button>
        )}
        {mode === "installed" && (
          <span className="inline-flex items-center gap-1.5 text-sm font-medium text-ok">
            <Check size={16} /> Installed
          </span>
        )}
      </div>
      {mode === "ios" && (
        <p className="mt-4 rounded-2xl bg-surface-2 px-4 py-3 text-sm">
          On iPhone or iPad, open this page in Safari, tap <Share size={14} className="inline align-[-2px]" aria-label="Share" />{" "}
          <b>Share</b>, then <b>Add to Home Screen</b>.
        </p>
      )}
      {mode === "manual" && (
        <p className="mt-4 rounded-2xl bg-surface-2 px-4 py-3 text-sm">
          In Chrome or Edge, use the install icon at the right of the address bar, or open the browser menu and choose{" "}
          <b>Install StepStack Dashboard</b> (on Android: <b>Add to Home screen</b>).
        </p>
      )}
    </section>
  );
}
