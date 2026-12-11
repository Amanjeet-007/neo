import { ArrowRight } from "lucide-react";
import type { Metadata } from "next";
import { Hero } from "@/components/layout/hero-blocks";
import { JsonLd } from "@/components/seo/json-ld";
import { ButtonLink } from "@/components/ui/button";
import { Container, EmptyState, SectionHeading } from "@/components/ui/container";
import { publicEnv } from "@/config/env";
import { discountPercent, formatRupees } from "@/config/pricing";
import { siteConfig } from "@/config/site";
import { getPlans } from "@/modules/billing/billing.pricing";
import { learnCatalog } from "@/modules/learn/learn.catalog";
import { ProjectCard, ProjectGrid } from "@/modules/projects/components/project-card";
import { projectService } from "@/modules/projects/project.service";

export const metadata: Metadata = {
  title: { absolute: siteConfig.title },
  description: siteConfig.description,
  alternates: { canonical: "/" },
  openGraph: {
    title: siteConfig.title,
    description: siteConfig.description,
    url: "/",
    siteName: siteConfig.name,
    locale: "en_US",
    type: "website",
  },
  twitter: { card: "summary_large_image", title: siteConfig.title, description: siteConfig.description },
};

// Reads projects from the database: render on each visit so changes show at once.
export const dynamic = "force-dynamic";

export default async function HomePage() {
  const projects = projectService.public();
  const [all, featured, plans] = await Promise.all([projects.list(), projects.featured(2), getPlans()]);
  const featuredIds = new Set(featured.map((p) => p.id));
  const rest = all.filter((p) => !featuredIds.has(p.id));
  const tracks = learnCatalog.tracks().length;

  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@graph": [
            {
              "@type": "WebSite",
              "@id": `${publicEnv.siteUrl}/#website`,
              url: publicEnv.siteUrl,
              name: siteConfig.name,
              description: siteConfig.description,
              inLanguage: "en",
            },
            {
              "@type": "Organization",
              "@id": `${publicEnv.siteUrl}/#organization`,
              name: siteConfig.name,
              url: publicEnv.siteUrl,
            },
          ],
        }}
      />
      {/* ── Hero ── */}
      <Hero>
        <Container className="py-20 text-center sm:py-28">
          <p className="label-mono mb-5">
            <span className="text-accent">●</span> {tracks} learning {tracks === 1 ? "path" : "paths"} · {all.length}{" "}
            {all.length === 1 ? "project" : "projects"}
          </p>
          <h1 className="mx-auto max-w-3xl text-4xl font-semibold leading-[1.05] tracking-tight sm:text-6xl">
            Learn it. <span className="font-pixel text-accent">Build it.</span>
          </h1>
          <p className="mx-auto mt-6 max-w-xl text-balance text-lg text-muted">{siteConfig.description}</p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <ButtonLink href="/learn" size="lg">
              Start learning <ArrowRight size={18} />
            </ButtonLink>
            <ButtonLink href="/projects" size="lg" variant="secondary">
              Browse projects
            </ButtonLink>
          </div>
        </Container>
      </Hero>

      <Container className="space-y-24 py-20">
        {all.length === 0 && (
          <EmptyState title="No projects yet">Add your first one from the admin panel.</EmptyState>
        )}

        {featured.length > 0 && (
          <section>
            <SectionHeading index="01" title="Featured" />
            <div className="grid gap-5 md:grid-cols-2">
              {featured.map((p) => (
                <ProjectCard key={p.id} project={p} large />
              ))}
            </div>
          </section>
        )}

        {rest.length > 0 && (
          <section>
            <SectionHeading
              index={featured.length ? "02" : "01"}
              title="All projects"
              action={
                <ButtonLink href="/projects" variant="ghost" size="sm">
                  Filter by type <ArrowRight size={14} />
                </ButtonLink>
              }
            />
            <ProjectGrid projects={rest} />
          </section>
        )}

        {/* ── Pricing ── */}
        <section className="rounded-[2rem] border border-border bg-surface p-8 sm:p-12">
          <p className="font-pixel text-sm text-accent">pricing</p>
          <h2 className="mt-3 text-3xl font-semibold tracking-tight">Most lessons are free. Premium opens all of it.</h2>
          <p className="mt-3 max-w-xl text-muted">
            One payment unlocks every course and the project that closes each module. No subscription, no automatic renewal.
          </p>
          <div className="mt-6 flex flex-wrap gap-4">
            {plans.map((plan) => (
              <div key={plan.id} className="rounded-2xl border border-border px-5 py-4">
                <p className="label-mono text-muted">{plan.name}</p>
                <p className="mt-1 flex items-baseline gap-2">
                  <span className="text-2xl font-semibold tracking-tight">{formatRupees(plan.price)}</span>
                  {discountPercent(plan) && plan.listPrice && (
                    <s className="text-sm text-muted" aria-label={`Regular price ${formatRupees(plan.listPrice)}`}>
                      {formatRupees(plan.listPrice)}
                    </s>
                  )}
                </p>
              </div>
            ))}
          </div>
          <p className="mt-4 text-sm text-muted">Prices shown in ₹ for India. Outside India, Premium is priced in USD.</p>
          <ButtonLink href="/pricing" className="mt-6">
            See pricing <ArrowRight size={16} />
          </ButtonLink>
        </section>

        {/* ── Community CTA ── */}
        <section className="relative overflow-hidden rounded-[2rem] border border-border bg-surface p-8 sm:p-12">
          <div className="max-w-xl">
            <p className="font-pixel text-sm text-accent">community</p>
            <h2 className="mt-3 text-3xl font-semibold tracking-tight">
              Tell me what to build next.
            </h2>
            <p className="mt-3 text-muted">
              One room for every project. Tag a project with{" "}
              <code className="rounded bg-accent-soft px-1.5 py-0.5 font-mono text-sm text-accent">
                @project-name
              </code>{" "}
              and share feature ideas, bugs or upgrade requests.
            </p>
            <ButtonLink href="/community" className="mt-6">
              Open the room <ArrowRight size={16} />
            </ButtonLink>
          </div>
          <div
            aria-hidden
            className="pointer-events-none absolute right-10 top-1/2 hidden -translate-y-1/2 font-pixel text-[10rem] leading-none text-accent/15 md:block"
          >
            @
          </div>
        </section>
      </Container>
    </>
  );
}
