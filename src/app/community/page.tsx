import type { Metadata } from "next";
import { Container } from "@/components/ui/container";
import { authService } from "@/modules/auth/auth.service";
import { ChatRoom } from "@/modules/chat/components/chat-room";
import { chatService } from "@/modules/chat/chat.service";
import { projectService } from "@/modules/projects/project.service";

export const metadata: Metadata = {
  title: "Community",
  description: "Suggest features, report bugs and talk about any project.",
};

export default async function CommunityPage({ searchParams }: PageProps<"/community">) {
  const { project: slug } = await searchParams;
  const [viewer, projects] = await Promise.all([
    authService.getViewer(),
    projectService.public().refs(),
  ]);
  const activeProject = projects.find((p) => p.slug === slug) ?? null;

  const chat = chatService();
  const [messages, pinned] = await Promise.all([
    chat.feed({ projectId: activeProject?.id }),
    chat.pinned(),
  ]);

  return (
    <Container className="max-w-7xl py-8">
      <ChatRoom
        key={activeProject?.id ?? "all"}
        initialMessages={messages}
        initialPinned={pinned}
        projects={projects}
        viewer={viewer}
        activeProject={activeProject}
      />
    </Container>
  );
}
