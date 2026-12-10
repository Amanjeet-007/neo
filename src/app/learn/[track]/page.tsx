import { ArrowLeft, Check } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { JsonLd } from "@/components/seo/json-ld";
import { Container, SectionHeading } from "@/components/ui/container";
import { publicEnv } from "@/config/env";
import { pageSeo } from "@/config/seo";
import { siteConfig } from "@/config/site";
import { courseDiscussion } from "@/modules/chat/chat.preview";
import { RecentMentions } from "@/modules/chat/components/recent-mentions";
import { Syllabus, TrackProgressBar, TrackStart } from "@/modules/learn/components/track-ui";
import { learnCatalog } from "@/modules/learn/learn.catalog";
import { NotifyPro } from "@/modules/waitlist/components/notify-pro";

export function generateStaticParams() {
  return learnCatalog.tracks().map((t) => ({ track: t.slug }));
}

export const dynamicParams = false;

export async function generateMetadata({ params }: PageProps<"/learn/[track]">): Promise<Metadata> {
  const { track: slug } = await params;
  const track = learnCatalog.track(slug);
  if (!track) return { title: "Not found" };
  return pageSeo({
    title: `${track.title}: Free Course`,
    description: track.description || track.tagline,
    path: `/learn/${track.slug}`,
  });
}

export default async function TrackPage({ params }: PageProps<"/learn/[track]">) {
  const { track: slug } = await params;
  const track = learnCatalog.track(slug);
  if (!track) notFound();

  const stats = learnCatalog.stats(track);
  const available = track.status === "available";
  const discussion = await courseDiscussion(track.slug);

  return (
    <>
      {available && (
        <JsonLd
          data={{
            "@context": "https://schema.org",
            "@type": "Course",
            name: track.title,
            description: track.description,
            url: `${publicEnv.siteUrl}/learn/${track.slug}`,
            inLanguage: "en",
            educationalLevel: track.level,
            isAccessibleForFree: true,
            provider: { "@type": "Organization", name: siteConfig.name, url: publicEnv.siteUrl },
            offers: { "@type": "Offer", price: 0, priceCurrency: "USD", category: "Free" },
            hasCourseInstance: { "@type": "CourseInstance", courseMode: "online" },
          }}
        />
      )}
      <section className="border-b border-border">
        <Container className="py-10 sm:py-14">
          <Link href="/learn" className="mb-8 inline-flex items-center gap-1.5 text-sm text-muted hover:text-fg">
            <ArrowLeft size={14} /> All paths
          </Link>
          <div className="grid grid-cols-[minmax(0,1fr)] gap-10 lg:grid-cols-[1.3fr_1fr]">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone={available ? "accent" : "neutral"}>{available ? track.category : "Coming soon"}</Badge>
                <span className="label-mono">{track.level}</span>
              </div>
              <h1 className="mt-5 text-4xl font-semibold tracking-tight sm:text-5xl">{track.title}</h1>
              <p className="mt-4 max-w-2xl text-lg text-muted">{track.description}</p>
              <div className="mt-6 flex flex-wrap gap-x-6 gap-y-1 text-sm text-muted">
                <span>{stats.modules} modules</span>
                <span>{stats.lessons} lessons</span>
                {available && <span>{stats.ready} ready now</span>}
              </div>
              <div className="mt-8">
                {available ? (
                  <TrackStart track={track} />
                ) : (
                  <p className="rounded-2xl border border-dashed border-border px-5 py-4 text-sm text-muted">
                    This path is being written. The plan is below. Start with{" "}
                    <Link href="/learn/ml" className="text-accent underline underline-offset-2">
                      AI & Machine Learning
                    </Link>{" "}
                    in the meantime.
                  </p>
                )}
              </div>
            </div>
            <div className="rounded-3xl border border-border bg-surface p-6 self-start">
              <p className="label-mono mb-3">By the end you can</p>
              <ul className="space-y-2.5">
                {track.outcomes.map((o) => (
                  <li key={o} className="flex gap-2.5 text-sm">
                    <Check size={16} className="mt-0.5 shrink-0 text-ok" /> {o}
                  </li>
                ))}
              </ul>
              <TrackProgressBar track={track} className="mt-6 border-t border-border pt-5" />
            </div>
          </div>
        </Container>
      </section>

      <Container className="py-14">
        <SectionHeading index="01" title="Syllabus" description="Every module ends with a project." />
        <Syllabus track={track} />
        {discussion && (
          <section id="community" className="mt-16 max-w-3xl">
            <SectionHeading index="02" title="Community" description="Doubts, questions and ideas about this course." />
            <RecentMentions {...discussion} />
          </section>
        )}
        <div className="mt-14">
          <NotifyPro source={track.slug} />
        </div>
      </Container>
    </>
  );
}
