import Link from "next/link";
import { cn } from "@/lib/utils";
import { KIND_LABEL, type ProjectKind } from "../project.types";

export function KindFilter({ kinds, active }: { kinds: ProjectKind[]; active?: ProjectKind }) {
  const items: { label: string; href: string; on: boolean }[] = [
    { label: "All", href: "/projects", on: !active },
    ...kinds.map((k) => ({ label: KIND_LABEL[k], href: `/projects?kind=${k}`, on: active === k })),
  ];
  return (
    <div className="flex flex-wrap gap-2">
      {items.map((i) => (
        <Link
          key={i.href}
          href={i.href}
          className={cn(
            "rounded-full border px-4 py-1.5 text-sm transition",
            i.on
              ? "border-fg bg-fg text-bg"
              : "border-border text-muted hover:border-fg/40 hover:text-fg",
          )}
        >
          {i.label}
        </Link>
      ))}
    </div>
  );
}
