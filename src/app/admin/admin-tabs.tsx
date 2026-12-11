"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const TABS = [
  { href: "/admin", label: "Projects" },
  { href: "/admin/theme", label: "Theme" },
  { href: "/admin/users", label: "Users" },
  { href: "/admin/stepstack", label: "StepStack" },
  { href: "/admin/pricing", label: "Pricing" },
];

export function AdminTabs() {
  const pathname = usePathname();
  return (
    <nav aria-label="Admin" className="my-4 flex gap-1 overflow-x-auto border-b border-border">
      {TABS.map((tab) => {
        const active =
          tab.href === "/admin" ? pathname === "/admin" || pathname.startsWith("/admin/projects") : pathname === tab.href;
        return (
          <Link
            key={tab.href}
            href={tab.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "-mb-px shrink-0 border-b-2 px-3 py-2 text-sm whitespace-nowrap transition",
              active ? "border-accent text-fg" : "border-transparent text-muted hover:text-fg",
            )}
          >
            {tab.label}
          </Link>
        );
      })}
    </nav>
  );
}
