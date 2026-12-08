"use client";

import { Check } from "lucide-react";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import type { ActionResult } from "@/lib/action-result";
import { cn } from "@/lib/utils";
import { THEMES, type Palette } from "../themes";

/** A tiny picture of a page drawn in the given palette. */
function Preview({ palette: p, label }: { palette: Palette; label: string }) {
  return (
    <div className="rounded-xl border p-3" style={{ background: p.bg, borderColor: p.border }} aria-hidden="true">
      <p className="text-[10px] uppercase tracking-wider" style={{ color: p.muted }}>
        {label}
      </p>
      <p className="mt-1.5 text-sm font-semibold" style={{ color: p.fg }}>
        Learn by <span style={{ color: p.accent }}>doing.</span>
      </p>
      <div className="mt-2.5 rounded-lg border p-2" style={{ background: p.surface, borderColor: p.border }}>
        <div className="h-1.5 w-3/4 rounded-full" style={{ background: p.muted, opacity: 0.5 }} />
        <div className="mt-1.5 flex items-center gap-1.5">
          <span
            className="rounded-full px-2 py-0.5 text-[10px] font-medium"
            style={{ background: p.accent, color: p.accentFg }}
          >
            Run
          </span>
          <span className="h-3 w-3 rounded" style={{ background: p.accentSoft }} />
          <span className="h-3 w-3 rounded" style={{ background: p.surface2 }} />
        </div>
      </div>
    </div>
  );
}

export function ThemePicker({
  current,
  save,
}: {
  current: string;
  save: (id: string) => Promise<ActionResult<null>>;
}) {
  const [pending, startTransition] = useTransition();
  const [choice, setChoice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const apply = (id: string) => {
    setChoice(id);
    setError(null);
    startTransition(async () => {
      const result = await save(id).catch(() => ({ ok: false as const, error: "Could not reach the server." }));
      if (!result.ok) setError(result.error);
    });
  };

  return (
    <>
      {error && (
        <p role="alert" className="mb-4 rounded-2xl border border-danger/40 px-4 py-3 text-sm text-danger">
          {error}
        </p>
      )}
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {THEMES.map((theme) => {
          const active = theme.id === current;
          return (
            <li
              key={theme.id}
              data-theme-card={theme.id}
              className={cn(
                "flex flex-col rounded-3xl border bg-surface p-4",
                active ? "border-accent ring-4 ring-accent/15" : "border-border",
              )}
            >
              <div className="grid grid-cols-2 gap-2">
                <Preview palette={theme.light} label="Light" />
                <Preview palette={theme.dark} label="Dark" />
              </div>
              <h2 className="mt-4 font-semibold">{theme.name}</h2>
              <p className="mt-1 mb-4 text-sm text-muted">{theme.description}</p>
              {active ? (
                <p className="mt-auto flex h-9 items-center justify-center gap-1.5 text-sm font-medium text-accent">
                  <Check size={15} /> In use
                </p>
              ) : (
                <Button
                  variant="secondary"
                  size="sm"
                  className="mt-auto"
                  disabled={pending}
                  onClick={() => apply(theme.id)}
                >
                  {pending && choice === theme.id ? "Applying…" : `Use ${theme.name}`}
                </Button>
              )}
            </li>
          );
        })}
      </ul>
    </>
  );
}
