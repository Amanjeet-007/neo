import { BrainCircuit, IndianRupee, LayoutGrid, MessageSquare, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { siteConfig } from "@/config/site";
import { Container } from "../ui/container";
import { AccountButtons, AdminLink } from "./header-account";
import { ThemeToggle } from "./theme-toggle";

// Below `sm` the nav shows icons only, so the header fits on 360px phones.
const NAV_ICONS: Partial<Record<string, LucideIcon>> = {
  "/learn": BrainCircuit,
  "/projects": LayoutGrid,
  "/pricing": IndianRupee,
  "/community": MessageSquare,
};

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-border/70 bg-bg/80 backdrop-blur-md">
      <Container className="flex h-16 items-center justify-between gap-2 sm:gap-4">
        <Link href="/" className="flex shrink-0 items-center gap-2">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-accent font-pixel text-sm text-accent-fg">
            {siteConfig.name.slice(0, 1)}
          </span>
          <span className="hidden font-pixel text-lg lowercase tracking-tight sm:inline">{siteConfig.name}</span>
        </Link>

        <nav className="flex min-w-0 items-center gap-0.5 sm:gap-2">
          {siteConfig.nav.map((item) => {
            const Icon = NAV_ICONS[item.href];
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-label={item.label}
                className="rounded-full px-2 py-1.5 text-sm whitespace-nowrap text-muted sm:px-3 transition hover:bg-surface-2 hover:text-fg"
              >
                {Icon && <Icon size={18} className="sm:hidden" aria-hidden />}
                <span className={Icon ? "hidden sm:inline" : undefined}>{item.label}</span>
              </Link>
            );
          })}
          <AdminLink />
          <ThemeToggle />
          <AccountButtons />
        </nav>
      </Container>
    </header>
  );
}
