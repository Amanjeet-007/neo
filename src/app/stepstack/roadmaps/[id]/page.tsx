import { ArrowLeft, Sparkles } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { authService } from "@/modules/auth/auth.service";
import { RoadmapEditor } from "@/modules/stepstack/components/roadmap-editor";
import { stepstackService } from "@/modules/stepstack/stepstack.service";

export const metadata: Metadata = { title: "Roadmap · StepStack", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

/** One StepStack roadmap, from what the extension synced to Neo: read it, tick steps and write notes. */
export default async function StepstackRoadmapPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const viewer = await authService.getViewer();

  return (
    <Container className="max-w-3xl py-8 sm:py-12">
      <Link href="/stepstack/dashboard" className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-fg">
        <ArrowLeft size={14} aria-hidden /> Dashboard
      </Link>
      <div className="mt-4">
        {!viewer ? (
          <Notice title="Sign in to see this roadmap">
            Use the same Neo account you use in StepStack.
            <div className="mt-5">
              <ButtonLink href={`/sign-in?redirect_url=${encodeURIComponent(`/stepstack/roadmaps/${id}`)}`}>Sign in to Neo</ButtonLink>
            </div>
          </Notice>
        ) : (
          <Body userId={viewer.id} id={id} />
        )}
      </div>
    </Container>
  );
}

async function Body({ userId, id }: { userId: string; id: string }) {
  const result = await stepstackService()
    .roadmapDetail(userId, id)
    .catch((e: unknown) => {
      console.error("[stepstack] could not read the roadmap", e);
      return null;
    });

  if (result === null) return <Notice title="The roadmap could not load">Refresh the page in a minute.</Notice>;
  if (result.status === "missing") {
    return (
      <Notice title="This roadmap was not found">
        It may have been deleted, or it has not synced yet. Press <b>Sync now</b> in StepStack and try again.
        <div className="mt-5">
          <ButtonLink href="/stepstack/dashboard" variant="secondary">Back to the dashboard</ButtonLink>
        </div>
      </Notice>
    );
  }
  if (result.status === "premium_needed") {
    return (
      <Notice title="Roadmaps on the web are part of StepStack Premium">
        Your roadmaps stay safe on Neo. Get Premium to read and edit them here.
        <div className="mt-5">
          <ButtonLink href="/stepstack/premium">
            <Sparkles size={16} /> Get Premium
          </ButtonLink>
        </div>
      </Notice>
    );
  }
  return <RoadmapEditor roadmap={result.roadmap} />;
}

function Notice({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-3xl border border-border bg-surface p-5 sm:p-8">
      <h1 className="text-lg font-semibold tracking-tight">{title}</h1>
      <div className="mt-2 text-sm text-muted">{children}</div>
    </section>
  );
}
