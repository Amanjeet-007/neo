import type { Metadata } from "next";
import { Container } from "@/components/ui/container";
import { pageSeo } from "@/config/seo";
import { authService } from "@/modules/auth/auth.service";
import { ChatRoom } from "@/modules/chat/components/chat-room";
import { chatTopics } from "@/modules/chat/chat.directory";
import { chatService } from "@/modules/chat/chat.service";
import { learnCatalog } from "@/modules/learn/learn.catalog";

// ?course= / ?project= only pick a room on the same page.
export const metadata: Metadata = pageSeo({
  title: "Community",
  description: "Ask about a lesson, suggest features, report bugs and talk about any course or project.",
  path: "/community",
});

export default async function CommunityPage({ searchParams }: PageProps<"/community">) {
  const { project, course, lesson } = await searchParams;
  const chat = chatService();
  const [viewer, topics, pinned] = await Promise.all([authService.getViewer(), chatTopics(), chat.pinned()]);
  const activeTopic =
    topics.find((t) => (t.type === "course" ? t.slug === course : t.slug === project)) ?? null;

  // Arriving from a lesson: the message starts with the course tag and the lesson name.
  const track = activeTopic?.type === "course" ? learnCatalog.track(activeTopic.slug) : null;
  const asked = track && typeof lesson === "string" ? learnCatalog.lesson(track, lesson) : null;

  const messages = await chat.feed({ topicId: activeTopic?.id });

  return (
    <Container className="max-w-7xl py-8">
      <ChatRoom
        key={`${activeTopic?.id ?? "all"}:${asked?.slug ?? ""}`}
        initialMessages={messages}
        initialPinned={pinned}
        topics={topics}
        viewer={viewer}
        activeTopic={activeTopic}
        draft={track && asked ? `@${track.slug} ${asked.title}: ` : undefined}
      />
    </Container>
  );
}
