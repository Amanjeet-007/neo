import "server-only";
import { unstable_cache } from "next/cache";
import { chatTopics, courseTopics } from "./chat.directory";
import { chatService } from "./chat.service";
import type { ChatMessage, ChatTopic } from "./chat.types";

export const CHAT_TAG = "chat";

type Discussion = { topic: ChatTopic; topics: ChatTopic[]; messages: ChatMessage[] };

// Cached so course pages stay ready-made; refreshed at most once a minute.
const latest = unstable_cache(
  async (topicId: string) => ({
    topics: await chatTopics(),
    messages: (await chatService().feed({ topicId, limit: 5 })).reverse(),
  }),
  ["course-discussion"],
  { tags: [CHAT_TAG], revalidate: 60 },
);

/** The newest messages about a course, for its page. A database problem must not break the page. */
export async function courseDiscussion(slug: string): Promise<Discussion | null> {
  const topic = courseTopics().find((t) => t.slug === slug);
  if (!topic) return null;
  try {
    return { topic, ...(await latest(topic.id)) };
  } catch (e) {
    console.error(e);
    return { topic, topics: courseTopics(), messages: [] };
  }
}
