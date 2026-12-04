import { MessageSquare } from "lucide-react";
import Link from "next/link";
import { timeAgo } from "@/lib/utils";
import type { ProjectRef } from "@/modules/projects/project.types";
import type { ChatMessage } from "../chat.types";
import { MessageContent } from "./message-content";
import { Avatar } from "./message-item";

/** Server-rendered preview of the latest chat messages about one project. */
export function RecentMentions({
  project,
  messages,
  projects,
}: {
  project: ProjectRef;
  messages: ChatMessage[];
  projects: ProjectRef[];
}) {
  const bySlug = new Map(projects.map((p) => [p.slug, p]));
  return (
    <div className="rounded-3xl border border-border bg-surface">
      {messages.length === 0 ? (
        <div className="p-6 text-sm text-muted">
          No discussion yet. Got an idea or a bug? Start it in the community room.
        </div>
      ) : (
        <ul className="divide-y divide-border">
          {messages.map((m) => (
            <li key={m.id} className="flex gap-3 p-5">
              <Avatar name={m.user_name} image={m.user_image} size={32} />
              <div className="min-w-0 flex-1">
                <p className="text-sm">
                  <span className="font-semibold">{m.user_name}</span>{" "}
                  <span className="text-xs text-muted">{timeAgo(m.created_at)}</span>
                </p>
                <div className="line-clamp-3 text-muted">
                  <MessageContent content={m.content} projectsBySlug={bySlug} />
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
      <div className="border-t border-border p-4">
        <Link
          href={`/community?project=${project.slug}`}
          className="flex items-center gap-2 text-sm font-medium text-accent hover:underline"
        >
          <MessageSquare size={15} /> Discuss @{project.slug} in the community
        </Link>
      </div>
    </div>
  );
}
