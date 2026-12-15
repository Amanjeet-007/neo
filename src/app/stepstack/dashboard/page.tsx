import { Check, LayoutDashboard, Sparkles } from "lucide-react";
import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { DashboardView } from "@/modules/stepstack/components/dashboard-view";
import { InstallApp } from "@/modules/stepstack/components/install-app";
import { loadStepstackViewer, planLine } from "@/modules/stepstack/components/stepstack-next-step";
import type { DashboardResult } from "@/modules/stepstack/stepstack.dashboard";
import { STEPSTACK_STORE_URL } from "@/modules/stepstack/stepstack.features";
import { stepstackService } from "@/modules/stepstack/stepstack.service";
import type { StepstackViewerStatus } from "@/modules/stepstack/stepstack.types";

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
 * The StepStack web dashboard: tasks (which can be changed here), what is due, and the next topics of each
 * roadmap, from what the extension synced to Neo. Task changes reach StepStack at its next sync.
 */
export default async function StepstackDashboardPage() {
  const { viewer, status } = await loadStepstackViewer();

  if (!viewer) {
    return (
      <Shell>
        <Notice title="Sign in to see your dashboard">
          Use the same Neo account you use in StepStack (Account → Login with Neo).
          <div className="mt-5 flex flex-wrap gap-3">
            <ButtonLink href="/sign-in?redirect_url=/stepstack/dashboard">Sign in to Neo</ButtonLink>
            <ButtonLink href="/stepstack" variant="secondary">
              What is StepStack?
            </ButtonLink>
          </div>
        </Notice>
      </Shell>
    );
  }

  const result: DashboardResult | null = await stepstackService()
    .dashboard(viewer.id)
    .catch((e: unknown) => {
      console.error("[stepstack] could not read the dashboard", e);
      return null;
    });

  return (
    <Shell name={viewer.name} status={status}>
      {result === null ? (
        <Notice title="The dashboard could not load">Refresh the page in a minute.</Notice>
      ) : result.status === "premium_needed" || (status && !status.dashboard) ? (
        <Notice title="The dashboard is part of StepStack Premium">
          Your StepStack data is kept safe on Neo. Get Premium to see and edit your tasks and topics here again.
          <div className="mt-5 flex flex-wrap gap-3">
            <ButtonLink href="/stepstack/premium">
              <Sparkles size={16} /> Get Premium
            </ButtonLink>
            <ButtonLink href="/stepstack" variant="secondary">
              Free vs Premium
            </ButtonLink>
          </div>
        </Notice>
      ) : result.status === "empty" ? (
        <Setup connected={status?.connected ?? false} name={viewer.name} />
      ) : (
        <DashboardView data={result.data} />
      )}
      <div className="mt-6">
        <InstallApp />
      </div>
    </Shell>
  );
}

function Shell({ name, status, children }: { name?: string; status?: StepstackViewerStatus | null; children: React.ReactNode }) {
  return (
    <Container className="max-w-5xl py-8 sm:py-12">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <p className="font-pixel flex items-center gap-2 text-sm text-accent">
            <LayoutDashboard size={14} /> stepstack
          </p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight break-words sm:text-4xl">
            {name ? `Hi ${name.split(" ")[0]}` : "Your study dashboard"}
          </h1>
          {status && (
            <p className="mt-1 text-sm text-muted">
              {planLine(status)}
              {!status.premium && status.freemium && (
                <>
                  {" · "}
                  <Link href="/stepstack/premium" className="text-accent underline">Get Premium</Link>
                </>
              )}
            </p>
          )}
        </div>
        <nav aria-label="StepStack" className="flex flex-wrap gap-1 text-sm">
          <Link href="/stepstack" className="rounded-full px-3 py-1.5 text-muted hover:bg-surface-2 hover:text-fg">
            Plans
          </Link>
          <Link href="/profile" className="rounded-full px-3 py-1.5 text-muted hover:bg-surface-2 hover:text-fg">
            Account
          </Link>
        </nav>
      </div>
      <div className="mt-6">{children}</div>
    </Container>
  );
}

/** Nothing synced yet: a short checklist, with what is already done ticked. */
function Setup({ connected, name }: { connected: boolean; name: string }) {
  const steps = [
    {
      done: connected,
      title: "Add StepStack to Chrome",
      body: (
        <>
          Free on the{" "}
          <a href={STEPSTACK_STORE_URL} target="_blank" rel="noopener noreferrer" className="text-accent underline">
            Chrome Web Store
          </a>
          . Open it from the puzzle icon or the side panel.
        </>
      ),
    },
    {
      done: connected,
      title: "Log in with Neo",
      body: (
        <>
          In StepStack, open <b>Account</b> → <b>Login with Neo</b>, and choose this account ({name}).
        </>
      ),
    },
    {
      done: false,
      title: "Sync",
      body: (
        <>
          Press <b>Sync now</b> in Account. From then on StepStack syncs by itself, and your tasks and roadmaps appear here.
        </>
      ),
    },
  ];
  return (
    <section className="rounded-3xl border border-border bg-surface p-5 sm:p-8">
      <h2 className="text-lg font-semibold tracking-tight">Set up your dashboard</h2>
      <p className="mt-1 text-sm text-muted">Three steps, about a minute. Come back here when you are done.</p>
      <ol className="mt-6 space-y-4">
        {steps.map((s, i) => (
          <li key={s.title} className="flex gap-4">
            <span
              className={
                s.done
                  ? "grid h-8 w-8 shrink-0 place-items-center rounded-full bg-ok text-bg"
                  : "grid h-8 w-8 shrink-0 place-items-center rounded-full border border-border font-mono text-sm text-muted"
              }
            >
              {s.done ? <Check size={16} strokeWidth={3} aria-label="Done" /> : i + 1}
            </span>
            <div className="min-w-0">
              <p className={s.done ? "font-medium text-muted line-through" : "font-medium"}>{s.title}</p>
              <p className="mt-0.5 text-sm text-muted">{s.body}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

function Notice({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-3xl border border-border bg-surface p-5 sm:p-8">
      <h2 className="text-lg font-semibold tracking-tight">{title}</h2>
      <div className="mt-2 text-sm text-muted">{children}</div>
    </section>
  );
}
