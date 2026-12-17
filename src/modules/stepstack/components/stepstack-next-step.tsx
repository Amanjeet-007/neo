import { Check, LayoutDashboard, LogIn, Sparkles } from "lucide-react";
import { ButtonLink } from "@/components/ui/button";
import { authService } from "@/modules/auth/auth.service";
import type { Viewer } from "@/modules/auth/auth.types";
import { STEPSTACK_STORE_URL } from "../stepstack.features";
import { stepstackService } from "../stepstack.service";
import type { StepstackViewerStatus } from "../stepstack.types";

/** The signed-in person and their StepStack status. The status is null when signed out or unreadable. */
export async function loadStepstackViewer(): Promise<{ viewer: Viewer | null; status: StepstackViewerStatus | null }> {
  const viewer = await authService.getViewer();
  if (!viewer) return { viewer: null, status: null };
  const status = await stepstackService()
    .viewerStatus(viewer.id)
    .catch((e: unknown) => {
      console.error("[stepstack] could not read the viewer's status", e);
      return null;
    });
  return { viewer, status };
}

const fmt = (iso: string) => new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

/** One line about the person's plan: "Premium until 3 Mar 2027", "Free plan", ... */
export function planLine(s: StepstackViewerStatus): string {
  const e = s.entitlement;
  if (!s.premium) return s.freemium ? "Free plan" : "Free plan · every feature is free right now";
  if (e.source === "admin") return "Premium (admin)";
  if (e.lifetime) return "Premium · Lifetime";
  const until = e.period_end ? ` until ${fmt(e.period_end)}` : "";
  const why = e.source === "neo_bonus" ? "Premium (Neo Lifetime bonus)" : e.source === "launch_offer" ? "Premium (launch offer)" : e.source === "referral" ? "Premium (invite reward)" : "Premium";
  return `${why}${until}`;
}

/**
 * The one thing this person should do next with StepStack, as a banner with its button:
 * sign in → get Premium → connect the extension → open the dashboard.
 */
export async function StepstackNextStep({ redirectTo }: { redirectTo: string }) {
  const { viewer, status } = await loadStepstackViewer();

  if (!viewer) {
    return (
      <Banner
        title="Already use StepStack?"
        text="Sign in to Neo to see your plan, connect the extension and open your dashboard."
      >
        <ButtonLink href={`/sign-in?redirect_url=${encodeURIComponent(redirectTo)}`}>
          <LogIn size={16} /> Sign in
        </ButtonLink>
      </Banner>
    );
  }
  if (!status) return null;

  if (!status.dashboard) {
    return (
      <Banner title={planLine(status)} text="Get Premium for sync and your web dashboard: tasks and next topics on any device.">
        <ButtonLink href="/stepstack/premium">
          <Sparkles size={16} /> Get Premium
        </ButtonLink>
      </Banner>
    );
  }

  if (!status.connected) {
    return (
      <Banner
        tone="accent"
        title={`${planLine(status)} · one step left`}
        text={
          <>
            Connect StepStack: in the extension open <b>Account</b> and press <b>Login with Neo</b>. Don&apos;t have it?{" "}
            <a href={STEPSTACK_STORE_URL} target="_blank" rel="noopener noreferrer" className="text-accent underline">
              Add it to Chrome
            </a>
            .
          </>
        }
      >
        <ButtonLink href="/stepstack/dashboard" variant="secondary">
          <LayoutDashboard size={16} /> Open dashboard
        </ButtonLink>
      </Banner>
    );
  }

  return (
    <Banner
      tone="ok"
      title={
        <span className="inline-flex items-center gap-1.5">
          <Check size={16} className="text-ok" /> {planLine(status)}
        </span>
      }
      text={`StepStack is connected on ${status.devices} ${status.devices === 1 ? "browser" : "browsers"}. Your tasks and topics are on your dashboard.`}
    >
      <ButtonLink href="/stepstack/dashboard">
        <LayoutDashboard size={16} /> Open dashboard
      </ButtonLink>
    </Banner>
  );
}

function Banner({
  title,
  text,
  tone = "neutral",
  children,
}: {
  title: React.ReactNode;
  text: React.ReactNode;
  tone?: "neutral" | "accent" | "ok";
  children: React.ReactNode;
}) {
  const border = tone === "ok" ? "border-ok/40 bg-ok/5" : tone === "accent" ? "border-accent/50 bg-accent-soft/40" : "border-border bg-surface";
  return (
    <div className={`flex flex-col gap-4 rounded-3xl border p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6 ${border}`}>
      <div className="min-w-0">
        <p className="font-medium">{title}</p>
        <p className="mt-1 text-sm text-muted">{text}</p>
      </div>
      <div className="flex shrink-0 flex-wrap gap-2">{children}</div>
    </div>
  );
}
