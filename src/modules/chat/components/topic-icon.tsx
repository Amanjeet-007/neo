import { Binary, BrainCircuit, Database, GraduationCap, type LucideIcon } from "lucide-react";
import { KindIcon } from "@/modules/projects/components/project-badges";
import type { ChatTopic } from "../chat.types";

/** One icon per course, so ml, dsa and sql do not all look like the same graduation cap. */
const COURSE_ICONS: Record<string, LucideIcon> = { ml: BrainCircuit, dsa: Binary, sql: Database };

export function TopicIcon({ topic, size = 16 }: { topic: ChatTopic; size?: number }) {
  if (topic.logo_image)
    return <img src={topic.logo_image} alt="" className="shrink-0 rounded" style={{ width: size, height: size }} />;
  if (topic.type === "course") {
    const Icon = COURSE_ICONS[topic.slug] ?? GraduationCap;
    return <Icon size={size - 1} className="shrink-0" />;
  }
  return <KindIcon kind={topic.kind ?? "other"} size={size - 1} />;
}
