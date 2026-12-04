"use client";

import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";

type Props<T> = {
  items: T[];
  onChange: (items: T[]) => void;
  create: () => T;
  addLabel: string;
  render: (item: T, update: (patch: Partial<T>) => void, index: number) => ReactNode;
};

/** Generic add / remove / reorder editor used for links, features, steps, gallery. */
export function ListEditor<T>({ items, onChange, create, addLabel, render }: Props<T>) {
  const move = (from: number, to: number) => {
    if (to < 0 || to >= items.length) return;
    const next = items.slice();
    const [it] = next.splice(from, 1);
    next.splice(to, 0, it);
    onChange(next);
  };

  return (
    <div className="space-y-3">
      {items.map((item, i) => (
        <div key={i} className="flex gap-3 rounded-2xl border border-border bg-bg p-4">
          <span className="font-pixel pt-2 text-xs text-accent">{String(i + 1).padStart(2, "0")}</span>
          <div className="min-w-0 flex-1 space-y-3">
            {render(item, (patch) => onChange(items.map((x, j) => (j === i ? { ...x, ...patch } : x))), i)}
          </div>
          <div className="flex flex-col gap-1">
            <Button type="button" variant="ghost" size="icon" onClick={() => move(i, i - 1)} aria-label="Move up">
              <ArrowUp size={14} />
            </Button>
            <Button type="button" variant="ghost" size="icon" onClick={() => move(i, i + 1)} aria-label="Move down">
              <ArrowDown size={14} />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="hover:text-danger"
              onClick={() => onChange(items.filter((_, j) => j !== i))}
              aria-label="Remove"
            >
              <Trash2 size={14} />
            </Button>
          </div>
        </div>
      ))}
      <Button type="button" variant="secondary" size="sm" onClick={() => onChange([...items, create()])}>
        <Plus size={14} /> {addLabel}
      </Button>
    </div>
  );
}
