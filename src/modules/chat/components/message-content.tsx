import Link from "next/link";
import type { ProjectRef } from "@/modules/projects/project.types";
import { tokenize } from "../mention";

export function MessageContent({
  content,
  projectsBySlug,
}: {
  content: string;
  projectsBySlug: Map<string, ProjectRef>;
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
          const project = projectsBySlug.get(seg.slug);
          if (!project) return <span key={i}>{seg.value}</span>;
          return (
            <Link
              key={i}
              href={`/community?project=${project.slug}`}
              className="whitespace-nowrap rounded-md bg-accent-soft px-1 py-0.5 font-medium text-accent hover:underline"
              title={`See all messages about ${project.name}`}
            >
              @{project.slug}
            </Link>
          );
        }
        return <span key={i}>{seg.value}</span>;
      })}
    </p>
  );
}
