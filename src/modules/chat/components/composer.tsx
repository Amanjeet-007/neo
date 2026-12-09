"use client";

import { SignInButton } from "@clerk/nextjs";
import { SendHorizontal, X } from "lucide-react";
import { useMemo, useRef, useState } from "react";
import { buttonClass } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { Viewer } from "@/modules/auth/auth.types";
import { CHAT_MAX_LENGTH, type ChatMessage, type ChatTopic } from "../chat.types";
import { activeMentionQuery } from "../mention";
import { TopicIcon } from "./topic-icon";

type Props = {
  viewer: Viewer | null;
  topics: ChatTopic[];
  replyTo: ChatMessage | null;
  onCancelReply: () => void;
  onSend: (content: string) => Promise<boolean>;
  /** The tag every message in this channel starts with, e.g. "@dsa ". */
  prefix?: string;
  /** What the box holds when the page opens. */
  draft?: string;
};

export function Composer({ viewer, topics, replyTo, onCancelReply, onSend, prefix = "", draft = prefix }: Props) {
  const [text, setText] = useState(draft);
  const [caret, setCaret] = useState(text.length);
  const [highlight, setHighlight] = useState(0);
  const [sending, setSending] = useState(false);
  const ref = useRef<HTMLTextAreaElement>(null);

  const query = activeMentionQuery(text, caret);
  const suggestions = useMemo(() => {
    if (query === null) return [];
    return topics
      .filter((p) => p.slug.includes(query) || p.name.toLowerCase().includes(query))
      .slice(0, 6);
  }, [topics, query]);
  const open = suggestions.length > 0;
  // A tag on its own is not a message.
  const empty = !text.trim() || text.trim() === prefix.trim();

  if (!viewer) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-surface p-4">
        <p className="text-sm text-muted">
          Sign in with your email to ask about a lesson, suggest features or report bugs.
        </p>
        <SignInButton mode="modal">
          <button className={buttonClass("primary", "sm")}>Sign in to chat</button>
        </SignInButton>
      </div>
    );
  }

  function pick(p: ChatTopic) {
    const before = text.slice(0, caret).replace(/@([a-z0-9-]*)$/i, `@${p.slug} `);
    const next = before + text.slice(caret);
    setText(next);
    requestAnimationFrame(() => {
      ref.current?.focus();
      ref.current?.setSelectionRange(before.length, before.length);
      setCaret(before.length);
    });
  }

  async function submit() {
    const content = text.trim();
    if (empty || sending) return;
    setSending(true);
    const sent = await onSend(content);
    setSending(false);
    if (sent) {
      setText(prefix);
      setCaret(prefix.length);
    }
    ref.current?.focus();
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (open) {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        setHighlight((h) => (h + 1) % suggestions.length);
        return;
      }
      if (e.key === "ArrowUp") {
        e.preventDefault();
        setHighlight((h) => (h - 1 + suggestions.length) % suggestions.length);
        return;
      }
      if (e.key === "Enter" || e.key === "Tab") {
        e.preventDefault();
        pick(suggestions[Math.min(highlight, suggestions.length - 1)]);
        return;
      }
    }
    if (e.key === "Escape" && replyTo) onCancelReply();
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      void submit();
    }
  }

  const remaining = CHAT_MAX_LENGTH - text.length;

  return (
    <div className="relative">
      {open && (
        <ul className="absolute bottom-full left-0 z-10 mb-2 w-72 overflow-hidden rounded-xl border border-border bg-surface p-1 shadow-xl">
          <li className="label-mono px-2 py-1.5">Tag a course or project</li>
          {suggestions.map((p, i) => (
            <li key={p.id}>
              <button
                type="button"
                onMouseDown={(e) => (e.preventDefault(), pick(p))}
                className={cn(
                  "flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm",
                  i === highlight ? "bg-accent-soft text-accent" : "hover:bg-surface-2",
                )}
              >
                <TopicIcon topic={p} size={20} />
                <span className="truncate font-medium">{p.name}</span>
                <span className="ml-auto font-mono text-xs text-muted">@{p.slug}</span>
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className="rounded-2xl border border-border bg-surface focus-within:border-accent focus-within:ring-2 focus-within:ring-accent/20">
        {replyTo && (
          <div className="flex items-center justify-between gap-2 border-b border-border px-4 py-2 text-xs text-muted">
            <span className="truncate">
              Replying to <b className="text-fg">{replyTo.user_name}</b>: {replyTo.content.slice(0, 80)}
            </span>
            <button onClick={onCancelReply} aria-label="Cancel reply" className="hover:text-fg">
              <X size={14} />
            </button>
          </div>
        )}
        <div className="flex items-end gap-2 p-2">
          <textarea
            ref={ref}
            rows={1}
            value={text}
            maxLength={CHAT_MAX_LENGTH}
            placeholder="Message… type @ to tag a course or project"
            onChange={(e) => {
              setText(e.target.value);
              setCaret(e.target.selectionStart);
              setHighlight(0);
            }}
            onSelect={(e) => setCaret(e.currentTarget.selectionStart)}
            onKeyDown={onKeyDown}
            className="max-h-40 min-h-10 flex-1 resize-none bg-transparent px-2 py-2 text-[15px] outline-none placeholder:text-muted/70 [field-sizing:content]"
          />
          <button
            type="button"
            onClick={() => void submit()}
            disabled={empty || sending}
            className={buttonClass("primary", "icon")}
            aria-label="Send"
          >
            <SendHorizontal size={16} />
          </button>
        </div>
      </div>
      <p className="mt-1.5 flex justify-between px-1 text-[11px] text-muted">
        <span>Enter to send · Shift+Enter for new line</span>
        {remaining < 200 && <span className={cn(remaining < 0 && "text-danger")}>{remaining}</span>}
      </p>
    </div>
  );
}
