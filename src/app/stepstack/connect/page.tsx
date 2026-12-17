import { Link2 } from "lucide-react";
import { cookies } from "next/headers";
import type { Metadata } from "next";
import { Button, ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { authService } from "@/modules/auth/auth.service";
import { approveConnectAction, denyConnectAction } from "@/modules/stepstack/stepstack.actions";
import { stepstackService } from "@/modules/stepstack/stepstack.service";

export const metadata: Metadata = { title: "Connect StepStack", robots: { index: false, follow: false } };

/**
 * Opened by the StepStack extension (chrome.identity.launchWebAuthFlow) with redirect_uri, state and a
 * PKCE code_challenge. The person signs in to Neo if needed and presses Connect; the extension then gets
 * a one-time code that it trades for a token at /api/stepstack/token.
 */
export default async function ConnectStepstackPage({ searchParams }: PageProps<"/stepstack/connect">) {
  const params = await searchParams;
  const request = stepstackService().parseConnectRequest(params);
  const viewer = await authService.getViewer();
  const invite = (await cookies()).get("ss_ref")?.value ?? "";

  if ("error" in request) {
    return (
      <Shell title="Can't connect">
        <p className="mt-3 text-muted">{request.error}</p>
      </Shell>
    );
  }

  if (!viewer) {
    const here = `/stepstack/connect?${new URLSearchParams({
      redirect_uri: request.redirectUri,
      state: request.state,
      code_challenge: request.codeChallenge,
      code_challenge_method: "S256",
    })}`;
    return (
      <Shell title="Connect StepStack to Neo">
        <p className="mt-3 text-muted">
          Sign in to your Neo account first. StepStack uses it for Premium and, later, to keep your roadmaps in sync.
        </p>
        <ButtonLink href={`/sign-in?redirect_url=${encodeURIComponent(here)}`} className="mt-6 w-full">
          Sign in to Neo
        </ButtonLink>
      </Shell>
    );
  }

  return (
    <Shell title="Connect StepStack to Neo">
      <p className="mt-3 text-muted">
        StepStack will be connected to <span className="font-medium text-fg">{viewer.name}</span>&apos;s Neo account. It can
        check your StepStack Premium and see your name and email. It cannot see anything else in your account.
      </p>
      <form className="mt-6 flex flex-col gap-3 sm:flex-row-reverse">
        <input type="hidden" name="redirect_uri" value={request.redirectUri} />
        <input type="hidden" name="state" value={request.state} />
        <input type="hidden" name="code_challenge" value={request.codeChallenge} />
        <div className="sm:order-last sm:basis-full">
          <label htmlFor="ref" className="text-xs text-muted">
            Invite code from a friend (optional): you both get 30 days of Premium
          </label>
          <input
            id="ref"
            name="ref"
            defaultValue={invite}
            maxLength={8}
            autoComplete="off"
            spellCheck={false}
            placeholder="e.g. K7M2QX9P"
            className="mt-1 w-full rounded-full border border-border bg-bg px-4 py-2 font-mono text-sm uppercase"
          />
        </div>
        <Button formAction={approveConnectAction} className="sm:flex-1">
          Connect
        </Button>
        <Button formAction={denyConnectAction} variant="secondary" className="sm:flex-1">
          Cancel
        </Button>
      </form>
      <p className="mt-6 text-xs text-muted">
        Not you? Sign out of Neo in another tab, then press Connect in StepStack again. You can disconnect StepStack any
        time from your Neo profile.
      </p>
    </Shell>
  );
}

function Shell({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <Container className="max-w-md py-16 sm:py-24">
      <div className="rounded-3xl border border-border bg-surface p-7">
        <Link2 className="text-accent" size={28} aria-hidden />
        <h1 className="mt-4 text-2xl font-semibold tracking-tight">{title}</h1>
        {children}
      </div>
    </Container>
  );
}
