import { ArrowLeft, ArrowRight, Sparkles } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Container, SectionHeading } from "@/components/ui/container";
import { pageSeo } from "@/config/seo";
import { RecentMentions } from "@/modules/chat/components/recent-mentions";
import { chatTopics } from "@/modules/chat/chat.directory";
import { chatService } from "@/modules/chat/chat.service";
import { projectTopic } from "@/modules/chat/chat.topics";
import { KindBadge, StatusBadge } from "@/modules/projects/components/project-badges";
import { ProjectFeatures } from "@/modules/projects/components/project-features";
import { ProjectGallery } from "@/modules/projects/components/project-gallery";
import { ProjectHowTo } from "@/modules/projects/components/project-how-to";
import { ProjectLinks } from "@/modules/projects/components/project-links";
import { getPublishedProject } from "@/modules/projects/project.service";
import { StepstackNextStep } from "@/modules/stepstack/components/stepstack-next-step";
import { isStepstackProject, projectPlansHref } from "@/modules/stepstack/stepstack.features";

export async function generateMetadata({
  params,
}: PageProps<"/projects/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const project = await getPublishedProject(slug);
  if (!project) return { title: "Not found" };
  return pageSeo({
    title: project.name,
    description: project.tagline || undefined,
    path: `/projects/${project.slug}`,
    image: project.cover_image || undefined,
  });
}

export default async function ProjectPage({ params }: PageProps<"/projects/[slug]">) {
  const { slug } = await params;
  const [project, topics] = await Promise.all([getPublishedProject(slug), chatTopics()]);
  if (!project) notFound();

  const mentions = await chatService().feed({ topicId: project.id, limit: 5 });

  const sections = [
    project.description && { id: "about", label: "About" },
    project.features.length > 0 && { id: "features", label: "Features" },
    project.how_to_use.length > 0 && { id: "how-to-use", label: "How to use" },
    { id: "community", label: "Community" },
  ].filter(Boolean) as { id: string; label: string }[];

  let n = 0;
  const idx = () => String(++n).padStart(2, "0");

  return (
    <>
      <section className="border-b border-border">
        <Container className="py-12">
          <Link
            href="/projects"
            className="mb-8 inline-flex items-center gap-1.5 text-sm text-muted hover:text-fg"
          >
            <ArrowLeft size={14} /> All projects
          </Link>

          <div className="grid grid-cols-[minmax(0,1fr)] items-center gap-10 lg:grid-cols-[1fr_1.1fr]">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <KindBadge kind={project.kind} />
                <StatusBadge status={project.status} />
              </div>
              <div className="mt-5 flex items-center gap-4">
                {project.logo_image && (
                  <img
                    src={project.logo_image}
                    alt=""
                    className="h-14 w-14 rounded-2xl border border-border object-cover"
                  />
                )}
                <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">{project.name}</h1>
              </div>
              {project.tagline && <p className="mt-4 text-lg text-muted">{project.tagline}</p>}
              <div className="mt-7">
                <ProjectLinks links={project.links} />
              </div>
              {isStepstackProject(project) && (
                <div className="mt-7">
                  <StepstackNextStep redirectTo={`/projects/${project.slug}`} />
                </div>
              )}
              {project.tech_stack.length > 0 && (
                <div className="mt-7 flex flex-wrap gap-x-4 gap-y-1">
                  {project.tech_stack.map((t) => (
                    <span key={t} className="font-mono text-xs text-muted">
                      #{t}
                    </span>
                  ))}
                </div>
              )}
            </div>
            {project.cover_image && (
              <img
                src={project.cover_image}
                alt={`${project.name} preview`}
                className="w-full rounded-3xl border border-border shadow-[0_30px_60px_-30px_rgba(0,0,0,0.4)]"
              />
            )}
          </div>
        </Container>
      </section>

      {/* in-page nav */}
      <div className="sticky top-16 z-30 border-b border-border bg-bg/85 backdrop-blur-md">
        <Container className="flex gap-1 overflow-x-auto py-2">
          {sections.map((s) => (
            <a
              key={s.id}
              href={`#${s.id}`}
              className="shrink-0 rounded-full px-3 py-1 text-sm text-muted hover:bg-surface-2 hover:text-fg"
            >
              {s.label}
            </a>
          ))}
          <Link
            href={projectPlansHref(project)}
            className="ml-auto flex shrink-0 items-center gap-1 rounded-full px-3 py-1 text-sm text-accent hover:bg-accent-soft"
          >
            <Sparkles size={14} /> Plans
          </Link>
        </Container>
      </div>

      <Container className="space-y-24 py-16 [&>section]:scroll-mt-32">
        {project.description && (
          <section id="about">
            <SectionHeading index={idx()} title="About" />
            <p className="prose-body max-w-3xl text-lg">{project.description}</p>
          </section>
        )}

        {project.gallery.length > 0 && (
          <section id="gallery">
            <ProjectGallery images={project.gallery} />
          </section>
        )}

        {project.features.length > 0 && (
          <section id="features">
            <SectionHeading index={idx()} title="Features" />
            <ProjectFeatures features={project.features} />
          </section>
        )}

        {project.how_to_use.length > 0 && (
          <section id="how-to-use">
            <SectionHeading
              index={idx()}
              title="How to use"
              description={`Get started with ${project.name} in ${project.how_to_use.length} steps.`}
            />
            <div className="pl-4">
              <ProjectHowTo steps={project.how_to_use} />
            </div>
          </section>
        )}

        <section id="community">
          <SectionHeading
            index={idx()}
            title="Community"
            description="Feature requests, upgrade ideas and questions from users."
          />
          <div className="grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-[1.4fr_1fr]">
            <RecentMentions topic={projectTopic(project)} messages={mentions.slice().reverse()} topics={topics} />
            <Link
              href={projectPlansHref(project)}
              className="group flex flex-col justify-between rounded-3xl border border-border bg-surface p-6 transition hover:border-accent/50"
            >
              <div>
                <Sparkles className="text-accent" />
                <h3 className="mt-4 text-xl font-semibold">Plans & Pro</h3>
                <p className="mt-2 text-sm text-muted">
                  See what&apos;s free and what&apos;s coming in Pro for {project.name}.
                </p>
              </div>
              <span className="mt-6 flex items-center gap-1 text-sm font-medium text-accent">
                View plans <ArrowRight size={14} className="transition group-hover:translate-x-1" />
              </span>
            </Link>
          </div>
        </section>
      </Container>
    </>
  );
}
