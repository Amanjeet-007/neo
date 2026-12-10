import type { ProjectKind } from "@/modules/projects/project.types";

/** Something a message can be about, tagged with @slug: a project or a course. */
export type ChatTopic = {
  id: string;
  type: "project" | "course";
  slug: string;
  name: string;
  logo_image: string | null;
  kind: ProjectKind | null; // projects only
};

export type ChatMessage = {
  id: string;
  user_id: string;
  user_name: string;
  user_image: string | null;
  content: string;
  mentions: string[]; // ids of the projects and courses tagged
  reply_to: string | null;
  is_pinned: boolean;
  created_at: string;
  /** Set when the author changed the text after posting. */
  edited_at: string | null;
};

export const CHAT_MAX_LENGTH = 2000;
export const CHAT_PAGE_SIZE = 40;
export const CHAT_COOLDOWN_MS = 3000;
