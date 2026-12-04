import { Show, SignInButton, UserButton } from "@clerk/nextjs";
import Link from "next/link";
import { siteConfig } from "@/config/site";
import { authService } from "@/modules/auth/auth.service";
import { buttonClass } from "../ui/button";
import { Container } from "../ui/container";
import { ThemeToggle } from "./theme-toggle";

export async function SiteHeader() {
  const viewer = await authService.getViewer();

  return (
    <header className="sticky top-0 z-40 border-b border-border/70 bg-bg/80 backdrop-blur-md">
      <Container className="flex h-16 items-center justify-between gap-4">
        <Link href="/" className="flex items-center gap-2">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-accent font-pixel text-sm text-accent-fg">
            {siteConfig.name.slice(0, 1)}
          </span>
          <span className="font-pixel text-lg lowercase tracking-tight">{siteConfig.name}</span>
        </Link>

        <nav className="flex items-center gap-1 sm:gap-2">
          {siteConfig.nav.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="rounded-full px-3 py-1.5 text-sm text-muted transition hover:bg-surface-2 hover:text-fg"
            >
              {item.label}
            </Link>
          ))}
          {viewer?.isAdmin && (
            <Link
              href="/admin"
              className="rounded-full px-3 py-1.5 text-sm text-accent transition hover:bg-accent-soft"
            >
              Admin
            </Link>
          )}
          <ThemeToggle />
          <Show when="signed-out">
            <SignInButton mode="modal">
              <button className={buttonClass("primary", "sm")}>Sign in</button>
            </SignInButton>
          </Show>
          <Show when="signed-in">
            <UserButton />
          </Show>
        </nav>
      </Container>
    </header>
  );
}
