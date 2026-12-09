import Link from "next/link";
import { channelHref } from "../chat.topics";
import type { ChatTopic } from "../chat.types";
import { tokenize } from "../mention";

export function MessageContent({
  content,
  topicsBySlug,
}: {
  content: string;
  topicsBySlug: Map<string, ChatTopic>;
}) {
  return (
    <p className="whitespace-pre-wrap break-words text-[15px] leading-relaxed">
      {tokenize(content).map((seg, i) => {
        if (seg.type === "link")
          return (
            <a
              key={i}
              href={seg.value}
              target="_blank"
              rel="noopener noreferrer nofollow"
              className="text-accent underline underline-offset-2"
            >
              {seg.value}
            </a>
          );
        if (seg.type === "mention") {
          const topic = topicsBySlug.get(seg.slug);
          if (!topic) return <span key={i}>{seg.value}</span>;
          return (
            <Link
              key={i}
              href={channelHref(topic)}
              className="whitespace-nowrap rounded-md bg-accent-soft px-1 py-0.5 font-medium text-accent hover:underline"
              title={`See all messages about ${topic.name}`}
            >
              @{topic.slug}
            </Link>
          );
        }
        return <span key={i}>{seg.value}</span>;
      })}
    </p>
  );
}
