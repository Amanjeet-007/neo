/** Pure helpers about chat topics, shared by server and client. */
import type { ProjectRef } from "@/modules/projects/project.types";
import type { ChatTopic } from "./chat.types";

/** The community room filtered to one project or course. */
export const channelHref = (t: ChatTopic) => `/community?${t.type}=${t.slug}`;

/** The topic's own page. */
export const topicHref = (t: ChatTopic) => (t.type === "course" ? `/learn/${t.slug}` : `/projects/${t.slug}`);

export const projectTopic = (p: ProjectRef): ChatTopic => ({
  id: p.id,
  type: "project",
  slug: p.slug,
  name: p.name,
  logo_image: p.logo_image,
  kind: p.kind,
});
