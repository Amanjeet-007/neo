import { LayoutDashboard, Sparkles } from "lucide-react";
import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { authService } from "@/modules/auth/auth.service";
import { DashboardView } from "@/modules/stepstack/components/dashboard-view";
import { InstallApp } from "@/modules/stepstack/components/install-app";
import type { DashboardResult } from "@/modules/stepstack/stepstack.dashboard";
import { stepstackService } from "@/modules/stepstack/stepstack.service";

export const metadata: Metadata = {
  title: "StepStack Dashboard",
  robots: { index: false, follow: false },
  // Only this page links the manifest, so only the dashboard installs as an app.
  manifest: "/stepstack/dashboard.webmanifest",
  appleWebApp: { capable: true, title: "StepStack", statusBarStyle: "default" },
  icons: { apple: "/stepstack/app-icon/192" },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f6f5f1" },
    { media: "(prefers-color-scheme: dark)", color: "#0c0c0b" },
  ],
};

/**
 * The StepStack web dashboard: tasks, what is due, and the next topics of each roadmap, read from what the
 * extension synced to Neo. Read-only: changes are made in StepStack and arrive with its next sync.
 */
export default async function StepstackDashboardPage() {
  const viewer = await authService.getViewer();

  if (!viewer) {
    return (
      <Shell>
        <Notice title="Sign in to see your dashboard">
          Use the same Neo account you logged in with in StepStack.
          <div className="mt-5">
            <ButtonLink href="/sign-in?redirect_url=/stepstack/dashboard">Sign in to Neo</ButtonLink>
          </div>
        </Notice>
      </Shell>
    );
  }

  const result: DashboardResult | null = await stepstackService()
    .dashboard(viewer.id)
    .catch((e: unknown) => {
      // The sync tables may not exist yet (migration 0008 not run).
      console.error("[stepstack] could not read the dashboard", e);
      return null;
    });

  return (
    <Shell name={viewer.name}>
      {result === null ? (
        <Notice title="The dashboard could not load">Try again in a minute.</Notice>
      ) : result.status === "empty" ? (
        <Notice title="Connect StepStack to fill your dashboard">
          <ol className="mt-1 list-decimal space-y-1 pl-5">
            <li>
              In StepStack, open <b>Account</b> and press <b>Login with Neo</b>. Use this account ({viewer.name}).
            </li>
            <li>
              Press <b>Sync now</b>. Your tasks and roadmaps then show up here.
            </li>
          </ol>
          <p className="mt-4">
            No StepStack yet? See <Link href="/stepstack" className="text-accent underline">what it does</Link>.
          </p>
        </Notice>
      ) : result.status === "premium_needed" ? (
        <Notice title="The dashboard is part of StepStack Premium">
          Your StepStack data is saved on Neo, but sync and the dashboard need Premium. Get Premium to see your tasks and topics
          here again.
          <div className="mt-5 flex flex-wrap gap-3">
            <ButtonLink href="/stepstack/premium">
              <Sparkles size={16} /> Get Premium
            </ButtonLink>
            <ButtonLink href="/stepstack" variant="secondary">
              Free vs Premium
            </ButtonLink>
          </div>
        </Notice>
      ) : (
        <DashboardView data={result.data} />
      )}
      <div className="mt-6">
        <InstallApp />
      </div>
    </Shell>
  );
}

function Shell({ name, children }: { name?: string; children: React.ReactNode }) {
  return (
    <Container className="max-w-5xl py-10 sm:py-14">
      <p className="font-pixel flex items-center gap-2 text-sm text-accent">
        <LayoutDashboard size={14} /> stepstack dashboard
      </p>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
        {name ? `${name.split(" ")[0]}'s study dashboard` : "Your study dashboard"}
      </h1>
      <div className="mt-8">{children}</div>
    </Container>
  );
}

function Notice({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-3xl border border-border bg-surface p-6 sm:p-8">
      <h2 className="text-lg font-semibold tracking-tight">{title}</h2>
      <div className="mt-2 text-sm text-muted">{children}</div>
    </section>
  );
}
