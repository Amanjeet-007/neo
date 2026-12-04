import { AppWindow, Blocks, Code2, Globe, Monitor, Package, Smartphone } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  KIND_LABEL,
  STATUS_LABEL,
  type ProjectKind,
  type ProjectStatus,
} from "../project.types";

const KIND_ICON = {
  web: Globe,
  mobile: Smartphone,
  extension: Blocks,
  desktop: Monitor,
  api: Code2,
  other: Package,
} satisfies Record<ProjectKind, unknown>;

export function KindIcon({ kind, size = 14 }: { kind: ProjectKind; size?: number }) {
  const Icon = KIND_ICON[kind] ?? AppWindow;
  return <Icon size={size} />;
}

export function KindBadge({ kind }: { kind: ProjectKind }) {
  return (
    <Badge>
      <KindIcon kind={kind} size={12} />
      {KIND_LABEL[kind]}
    </Badge>
  );
}

const STATUS_TONE = {
  live: "ok",
  beta: "accent",
  in_development: "warn",
  archived: "neutral",
} as const;

export function StatusBadge({ status }: { status: ProjectStatus }) {
  return (
    <Badge tone={STATUS_TONE[status]}>
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {STATUS_LABEL[status]}
    </Badge>
  );
}
