import { ArrowLeft, Check, MessageSquare, Sparkles } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { cn } from "@/lib/utils";
import { planService } from "@/modules/plans/plan.service";
import { formatPrice } from "@/modules/plans/plan.types";
import { getPublishedProject } from "@/modules/projects/project.service";
import { isStepstackProject } from "@/modules/stepstack/stepstack.features";

export async function generateMetadata({
  params,
}: PageProps<"/projects/[slug]/plans">): Promise<Metadata> {
  const { slug } = await params;
  const project = await getPublishedProject(slug);
  return { title: project ? `${project.name} plans` : "Plans" };
}

export default async function PlansPage({ params }: PageProps<"/projects/[slug]/plans">) {
  const { slug } = await params;
  const project = await getPublishedProject(slug);
  if (!project) notFound();
  // StepStack's Free vs Premium page is /stepstack (real prices and checkout).
  if (isStepstackProject(project)) permanentRedirect("/stepstack");
  const plans = await planService.public().forProject(project.id);

  return (
    <Container className="py-16">
      <Link
        href={`/projects/${project.slug}`}
        className="mb-8 inline-flex items-center gap-1.5 text-sm text-muted hover:text-fg"
      >
        <ArrowLeft size={14} /> {project.name}
      </Link>
      <p className="font-pixel text-sm text-accent">plans</p>
      <h1 className="mt-2 text-4xl font-semibold tracking-tight">{project.name} plans</h1>

      {plans.length === 0 ? (
        <div className="dot-grid mt-10 rounded-[2rem] border border-border p-10 text-center sm:p-16">
          <Sparkles className="mx-auto text-accent" size={32} />
          <h2 className="mt-4 text-2xl font-semibold">Pro is coming soon</h2>
          <p className="mx-auto mt-2 max-w-md text-muted">
            {project.name} is free right now. Tell me which features you&apos;d pay for. Your
            suggestions decide what goes into Pro.
          </p>
          <ButtonLink href={`/community?project=${project.slug}`} className="mt-6">
            <MessageSquare size={16} /> Suggest Pro features
          </ButtonLink>
        </div>
      ) : (
        <div className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {plans.map((plan) => (
            <div
              key={plan.id}
              className={cn(
                "flex flex-col rounded-3xl border bg-surface p-7",
                plan.is_highlighted ? "border-accent ring-4 ring-accent/10" : "border-border",
              )}
            >
              <h2 className="text-lg font-semibold">{plan.name}</h2>
              {plan.description && <p className="mt-1 text-sm text-muted">{plan.description}</p>}
              <p className="mt-5 text-3xl font-semibold tracking-tight">{formatPrice(plan)}</p>
              <ul className="mt-6 flex-1 space-y-2.5 text-sm">
                {plan.features.map((f) => (
                  <li key={f} className="flex gap-2">
                    <Check size={16} className="mt-0.5 shrink-0 text-accent" /> {f}
                  </li>
                ))}
              </ul>
              {/* Checkout gets wired here when payments launch */}
              <button
                disabled
                className="mt-7 h-11 rounded-full border border-border text-sm text-muted"
              >
                Coming soon
              </button>
            </div>
          ))}
        </div>
      )}
    </Container>
  );
}
