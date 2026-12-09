import { MessageSquare } from "lucide-react";
import Link from "next/link";
import { channelHref } from "../chat.topics";
import type { ChatMessage, ChatTopic } from "../chat.types";
import { MessageContent } from "./message-content";
import { Avatar } from "./message-item";
import { TimeAgo } from "./time-ago";

/** Server-rendered preview of the latest chat messages about one project or course. */
export function RecentMentions({
  topic,
  messages,
  topics,
}: {
  topic: ChatTopic;
  messages: ChatMessage[];
  topics: ChatTopic[];
}) {
  const bySlug = new Map(topics.map((t) => [t.slug, t]));
  return (
    <div className="rounded-3xl border border-border bg-surface">
      {messages.length === 0 ? (
        <div className="p-6 text-sm text-muted">
          {topic.type === "course"
            ? "No questions yet. Stuck on something? Ask in the community room."
            : "No discussion yet. Got an idea or a bug? Start it in the community room."}
        </div>
      ) : (
        <ul className="divide-y divide-border">
          {messages.map((m) => (
            <li key={m.id} className="flex gap-3 p-5">
              <Avatar name={m.user_name} image={m.user_image} size={32} />
              <div className="min-w-0 flex-1">
                <p className="text-sm">
                  <span className="font-semibold">{m.user_name}</span>{" "}
                  <TimeAgo iso={m.created_at} className="text-xs text-muted" />
                </p>
                <div className="line-clamp-3 text-muted">
                  <MessageContent content={m.content} topicsBySlug={bySlug} />
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
      <div className="border-t border-border p-4">
        <Link href={channelHref(topic)} className="flex items-center gap-2 text-sm font-medium text-accent hover:underline">
          <MessageSquare size={15} /> Discuss @{topic.slug} in the community
        </Link>
      </div>
    </div>
  );
}
