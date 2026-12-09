import { GraduationCap } from "lucide-react";
import { KindIcon } from "@/modules/projects/components/project-badges";
import type { ChatTopic } from "../chat.types";

export function TopicIcon({ topic, size = 16 }: { topic: ChatTopic; size?: number }) {
  if (topic.logo_image)
    return <img src={topic.logo_image} alt="" className="shrink-0 rounded" style={{ width: size, height: size }} />;
  if (topic.type === "course") return <GraduationCap size={size - 1} className="shrink-0" />;
  return <KindIcon kind={topic.kind ?? "other"} size={size - 1} />;
}
