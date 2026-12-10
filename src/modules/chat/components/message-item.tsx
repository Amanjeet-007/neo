"use client";

import { CornerUpLeft, Pencil, Pin, PinOff, Trash2 } from "lucide-react";
import { useState } from "react";
import { cn, timeAgo } from "@/lib/utils";
import type { Viewer } from "@/modules/auth/auth.types";
import { CHAT_MAX_LENGTH, type ChatMessage, type ChatTopic } from "../chat.types";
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
  topicsBySlug: Map<string, ChatTopic>;
  onReply: (m: ChatMessage) => void;
  onDelete: (m: ChatMessage) => void;
  /** Saves new text. Returns an error text, or null on success. */
  onEdit: (m: ChatMessage, content: string) => Promise<string | null>;
  onPin: (m: ChatMessage) => void;
};

export function MessageItem({
  message: m,
  parent,
  compact,
  viewer,
  topicsBySlug,
  onReply,
  onDelete,
  onEdit,
  onPin,
}: Props) {
  const canDelete = viewer && (viewer.id === m.user_id || viewer.isAdmin);
  const isMine = viewer?.id === m.user_id;
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(m.content);
  const [saving, setSaving] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);

  const startEdit = () => {
    setDraft(m.content);
    setEditError(null);
    setEditing(true);
  };
  const save = async () => {
    if (saving) return;
    if (draft.trim() === m.content) return setEditing(false);
    setSaving(true);
    const error = await onEdit(m, draft);
    setSaving(false);
    if (error) setEditError(error);
    else setEditing(false);
  };

  // One list of actions, shown as a hover bar on computers and as text buttons under the message on touch screens.
  const actions = viewer
    ? [
        { key: "reply", label: "Reply", icon: <CornerUpLeft size={14} />, run: () => onReply(m) },
        ...(isMine ? [{ key: "edit", label: "Edit", icon: <Pencil size={14} />, run: startEdit }] : []),
        ...(viewer.isAdmin
          ? [{ key: "pin", label: m.is_pinned ? "Unpin" : "Pin", icon: m.is_pinned ? <PinOff size={14} /> : <Pin size={14} />, run: () => onPin(m) }]
          : []),
        ...(canDelete ? [{ key: "delete", label: "Delete", icon: <Trash2 size={14} />, run: () => onDelete(m), danger: true }] : []),
      ]
    : [];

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

        {editing ? (
          <div className="mt-1">
            <textarea
              autoFocus
              value={draft}
              maxLength={CHAT_MAX_LENGTH}
              rows={Math.min(8, Math.max(2, draft.split("\n").length))}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Escape") setEditing(false);
                if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) void save();
              }}
              aria-label="Edit your message"
              className="w-full resize-y rounded-xl border border-border bg-bg px-3 py-2 text-[15px] outline-none focus:border-accent"
            />
            {editError && <p className="mt-1 text-xs text-danger">{editError}</p>}
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={save}
                disabled={saving || !draft.trim()}
                className="h-8 rounded-full bg-accent px-3 text-xs font-medium text-accent-fg disabled:opacity-50"
              >
                {saving ? "Saving…" : "Save"}
              </button>
              <button type="button" onClick={() => setEditing(false)} className="h-8 rounded-full px-3 text-xs text-muted hover:text-fg">
                Cancel
              </button>
              <span className="text-xs text-muted">Ctrl + Enter to save · Esc to cancel</span>
            </div>
          </div>
        ) : (
          <>
            <MessageContent content={m.content} topicsBySlug={topicsBySlug} />
            {m.edited_at && (
              <span className="text-xs text-muted" title={`Edited ${new Date(m.edited_at).toLocaleString("en-IN")}`}>
                (edited)
              </span>
            )}
            {actions.length > 0 && (
              <div className="mt-1 flex flex-wrap gap-1 [@media(hover:hover)]:hidden">
                {actions.map((a) => (
                  <button
                    key={a.key}
                    type="button"
                    onClick={a.run}
                    className={cn(
                      "inline-flex h-8 items-center gap-1.5 rounded-full border border-border px-3 text-xs text-muted",
                      "danger" in a && a.danger ? "active:text-danger" : "active:text-fg",
                    )}
                  >
                    {a.icon} {a.label}
                  </button>
                ))}
              </div>
            )}
          </>
        )}
      </div>

      {actions.length > 0 && !editing && (
        <div className="absolute -top-3 right-3 hidden items-center gap-0.5 rounded-lg border border-border bg-surface p-0.5 shadow-sm [@media(hover:hover)]:group-hover:flex">
          {actions.map((a) => (
            <IconBtn key={a.key} label={a.label} onClick={a.run} danger={"danger" in a && a.danger}>
              {a.icon}
            </IconBtn>
          ))}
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
