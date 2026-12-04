import { ArrowUpRight, BookOpen, GitBranch, Globe, Play, Store } from "lucide-react";
import { buttonClass } from "@/components/ui/button";
import { LINK_LABEL, type LinkType, type ProjectLink } from "../project.types";

const ICON: Record<LinkType, typeof Globe> = {
  website: Globe,
  chrome_store: Store,
  play_store: Store,
  app_store: Store,
  github: GitBranch,
  docs: BookOpen,
  video: Play,
  other: ArrowUpRight,
};

export function ProjectLinks({ links }: { links: ProjectLink[] }) {
  if (!links.length) return null;
  return (
    <div className="flex flex-wrap gap-2">
      {links.map((link, i) => {
        const Icon = ICON[link.type] ?? ArrowUpRight;
        return (
          <a
            key={`${link.url}-${i}`}
            href={link.url}
            target="_blank"
            rel="noopener noreferrer"
            className={buttonClass(i === 0 ? "primary" : "secondary", "md")}
          >
            <Icon size={16} />
            {link.label || LINK_LABEL[link.type]}
          </a>
        );
      })}
    </div>
  );
}
