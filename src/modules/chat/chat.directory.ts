import "server-only";
import { createHash } from "node:crypto";
import { learnCatalog } from "@/modules/learn/learn.catalog";
import { projectService } from "@/modules/projects/project.service";
import { projectTopic } from "./chat.topics";
import type { ChatTopic } from "./chat.types";

/**
 * Messages store what they are about as uuids (`chat_messages.mentions`).
 * Projects have one in the database. Courses live in files, so theirs is made from the slug:
 * the same slug always gives the same id. Renaming a course slug would leave its old messages behind.
 */
function courseChannelId(slug: string) {
  const h = createHash("sha1").update(`course:${slug}`).digest("hex");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20, 32)}`;
}

export function courseTopics(): ChatTopic[] {
  return learnCatalog
    .tracks()
    .filter((t) => t.status === "available")
    .map((t) => ({
      id: courseChannelId(t.slug),
      type: "course",
      slug: t.slug,
      name: t.title,
      logo_image: null,
      kind: null,
    }));
}

/** Everything that can be tagged with @slug. */
export async function chatTopics(): Promise<ChatTopic[]> {
  const projects = await projectService.public().refs();
  return [...courseTopics(), ...projects.map(projectTopic)];
}
