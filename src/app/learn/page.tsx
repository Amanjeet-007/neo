import { ArrowRight, BarChart3 } from "lucide-react";
import { Hero } from "@/components/layout/hero-blocks";
import { ButtonLink } from "@/components/ui/button";
import type { Metadata } from "next";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { pageSeo } from "@/config/seo";
import { Container, SectionHeading } from "@/components/ui/container";
import { TrackProgressBar } from "@/modules/learn/components/track-ui";
import { learnCatalog } from "@/modules/learn/learn.catalog";
import { VARIANTS } from "@/modules/learn/learn.types";
import { NotifyPro } from "@/modules/waitlist/components/notify-pro";

export const metadata: Metadata = pageSeo({
  title: "Learn AI, Machine Learning & DSA for Free",
  description:
    "Free, hands-on learning paths for AI, machine learning and DSA. Learn the terms, run code in your browser, and practise with easy, medium and hard tasks.",
  path: "/learn",
});

const LOOP = [
  { title: "Key terms", text: "Plain-language meanings first." },
  { title: "Explanation", text: "Short, with examples and common mistakes." },
  { title: "Try it", text: "Edit and run real code in your browser." },
  { title: "Quick check", text: "A few questions to test yourself." },
  { title: "Practice", text: "Easy, medium and hard tasks, checked automatically." },
  { title: "Build", text: "A project closes every module." },
];

export default function LearnPage() {
  const tracks = learnCatalog.tracks();

  return (
    <>
      <Hero>
        <Container className="py-14 text-center sm:py-24">
          <p className="label-mono mb-5">
            <span className="text-accent">●</span> Free · runs in the browser · no setup
          </p>
          <h1 className="mx-auto max-w-3xl text-4xl font-semibold leading-[1.05] tracking-tight sm:text-6xl">
            Learn by <span className="font-pixel text-accent">doing.</span>
          </h1>
          <p className="mx-auto mt-6 max-w-xl text-balance text-lg text-muted">
            Learning paths for AI, machine learning, problem solving and data. Pick Python or JavaScript where there
            is a choice, understand the words, run the code, then prove it with practice.
          </p>
          <div className="mt-8 flex justify-center">
            <ButtonLink href="/learn/me" variant="secondary">
              <BarChart3 size={16} /> My progress
            </ButtonLink>
          </div>
        </Container>
      </Hero>

      <Container className="space-y-20 py-14 sm:py-20">
        <section>
          <SectionHeading index="01" title="Learning paths" />
          <div className="grid gap-5 md:grid-cols-2">
            {tracks.map((track) => {
              const stats = learnCatalog.stats(track);
              const available = track.status === "available";
              return (
                <Link
                  key={track.slug}
                  href={`/learn/${track.slug}`}
                  className="group flex flex-col rounded-3xl border border-border bg-surface p-6 transition hover:border-fg/30 sm:p-7"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone={available ? "accent" : "neutral"}>{available ? track.category : "Coming soon"}</Badge>
                    <span className="label-mono">{track.level}</span>
                  </div>
                  <h2 className="mt-5 text-2xl font-semibold tracking-tight">{track.title}</h2>
                  <p className="mt-2 text-muted">{track.tagline}</p>
                  <div className="mt-6 flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted">
                    <span>{stats.modules} modules</span>
                    <span>{stats.lessons} lessons</span>
                    <span>{track.variants.map((v) => VARIANTS[v].label).join(" or ")}</span>
                  </div>
                  <TrackProgressBar track={track} className="mt-5" />
                  <span className="mt-auto inline-flex items-center gap-1.5 pt-6 text-sm font-medium text-accent">
                    {available ? "Open path" : "See what's planned"}
                    <ArrowRight size={15} className="transition group-hover:translate-x-0.5" />
                  </span>
                </Link>
              );
            })}
          </div>
        </section>

        <section>
          <SectionHeading
            index="02"
            title="How every lesson works"
            description="The same loop every time, so you always know what comes next."
          />
          <ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {LOOP.map((step, i) => (
              <li key={step.title} className="rounded-2xl border border-border bg-surface p-5">
                <p className="font-pixel text-sm text-accent">{String(i + 1).padStart(2, "0")}</p>
                <p className="mt-2 font-semibold">{step.title}</p>
                <p className="mt-1 text-sm text-muted">{step.text}</p>
              </li>
            ))}
          </ol>
        </section>

        <NotifyPro source="learn" />
      </Container>
    </>
  );
}
