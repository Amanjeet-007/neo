"use client";

import { CornerUpLeft, Pin, PinOff, Trash2 } from "lucide-react";
import { cn, timeAgo } from "@/lib/utils";
import type { Viewer } from "@/modules/auth/auth.types";
import type { ProjectRef } from "@/modules/projects/project.types";
import type { ChatMessage } from "../chat.types";
import { MessageContent } from "./message-content";

export function Avatar({ name, image, size = 36 }: { name: string; image: string | null; size?: number }) {
  return image ? (
    <img
      src={image}
      alt=""
      width={size}
      height={size}
      className="shrink-0 rounded-full border border-border object-cover"
      style={{ width: size, height: size }}
    />
  ) : (
    <span
      className="grid shrink-0 place-items-center rounded-full bg-surface-2 text-sm font-semibold"
      style={{ width: size, height: size }}
    >
      {name.slice(0, 1).toUpperCase()}
    </span>
  );
}

type Props = {
  message: ChatMessage;
  parent: ChatMessage | null | undefined;
  compact: boolean;
  viewer: Viewer | null;
  projectsBySlug: Map<string, ProjectRef>;
  onReply: (m: ChatMessage) => void;
  onDelete: (m: ChatMessage) => void;
  onPin: (m: ChatMessage) => void;
};

export function MessageItem({
  message: m,
  parent,
  compact,
  viewer,
  projectsBySlug,
  onReply,
  onDelete,
  onPin,
}: Props) {
  const canDelete = viewer && (viewer.id === m.user_id || viewer.isAdmin);
  const isMine = viewer?.id === m.user_id;

  return (
    <div
      id={`msg-${m.id}`}
      className={cn(
        "group relative flex gap-3 rounded-xl px-3 transition hover:bg-surface-2/60",
        compact ? "py-0.5" : "mt-3 py-1.5",
        m.is_pinned && "bg-accent-soft/50",
      )}
    >
      <div className="w-9 shrink-0">
        {!compact && <Avatar name={m.user_name} image={m.user_image} />}
      </div>

      <div className="min-w-0 flex-1">
        {m.reply_to && (
          <a
            href={`#msg-${m.reply_to}`}
            className="mb-1 flex items-center gap-1.5 truncate text-xs text-muted hover:text-fg"
          >
            <CornerUpLeft size={12} />
            {parent ? (
              <>
                <span className="font-medium">{parent.user_name}</span>
                <span className="truncate">{parent.content.slice(0, 80)}</span>
              </>
            ) : (
              <span>replied to an earlier message</span>
            )}
          </a>
        )}
        {!compact && (
          <div className="flex items-baseline gap-2">
            <span className={cn("text-sm font-semibold", isMine && "text-accent")}>
              {m.user_name}
            </span>
            <time className="text-xs text-muted" dateTime={m.created_at} suppressHydrationWarning>
              {timeAgo(m.created_at)}
            </time>
            {m.is_pinned && (
              <span className="flex items-center gap-1 text-xs text-accent">
                <Pin size={11} /> pinned
              </span>
            )}
          </div>
        )}
        <MessageContent content={m.content} projectsBySlug={projectsBySlug} />
      </div>

      {viewer && (
        <div className="absolute -top-3 right-3 hidden items-center gap-0.5 rounded-lg border border-border bg-surface p-0.5 shadow-sm group-hover:flex">
          <IconBtn label="Reply" onClick={() => onReply(m)}>
            <CornerUpLeft size={14} />
          </IconBtn>
          {viewer.isAdmin && (
            <IconBtn label={m.is_pinned ? "Unpin" : "Pin"} onClick={() => onPin(m)}>
              {m.is_pinned ? <PinOff size={14} /> : <Pin size={14} />}
            </IconBtn>
          )}
          {canDelete && (
            <IconBtn label="Delete" onClick={() => onDelete(m)} danger>
              <Trash2 size={14} />
            </IconBtn>
          )}
        </div>
      )}
    </div>
  );
}

function IconBtn({
  children,
  label,
  onClick,
  danger,
}: {
  children: React.ReactNode;
  label: string;
  onClick: () => void;
  danger?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={label}
      aria-label={label}
      className={cn(
        "grid h-7 w-7 place-items-center rounded-md text-muted transition hover:bg-surface-2",
        danger ? "hover:text-danger" : "hover:text-fg",
      )}
    >
      {children}
    </button>
  );
}
