import { cn } from "@/lib/utils";
import type { ProjectFeature } from "../project.types";

export function ProjectFeatures({ features }: { features: ProjectFeature[] }) {
  return (
    <div className="grid gap-px overflow-hidden rounded-3xl border border-border bg-border sm:grid-cols-2">
      {features.map((f, i) => (
        <div
          key={i}
          className={cn(
            "bg-surface p-6",
            // odd count → last card spans full row so no empty grey cell
            features.length % 2 === 1 && i === features.length - 1 && "sm:col-span-2",
          )}
        >
          <p className="font-pixel text-xs text-accent">{String(i + 1).padStart(2, "0")}</p>
          <h3 className="mt-2 font-semibold">{f.title}</h3>
          {f.description && <p className="mt-1.5 text-sm leading-relaxed text-muted">{f.description}</p>}
        </div>
      ))}
    </div>
  );
}
