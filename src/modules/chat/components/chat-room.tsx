"use client";

import { Hash, Loader2, Pin } from "lucide-react";
import Link from "next/link";
import { Fragment, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { getPublicClient } from "@/lib/supabase/public";
import { cn } from "@/lib/utils";
import type { Viewer } from "@/modules/auth/auth.types";
import {
  deleteMessageAction,
  editMessageAction,
  loadOlderAction,
  pinMessageAction,
  sendMessageAction,
} from "../chat.actions";
import { channelHref, topicHref } from "../chat.topics";
import { CHAT_PAGE_SIZE, type ChatMessage, type ChatTopic } from "../chat.types";
import { Composer } from "./composer";
import { MessageItem } from "./message-item";
import { TopicIcon } from "./topic-icon";

type Props = {
  initialMessages: ChatMessage[];
  initialPinned: ChatMessage[];
  topics: ChatTopic[];
  viewer: Viewer | null;
  activeTopic: ChatTopic | null;
  /** Start of a message, when arriving from a lesson. */
  draft?: string;
};

const GROUP_WINDOW_MS = 5 * 60 * 1000;

export function ChatRoom({ initialMessages, initialPinned, topics, viewer, activeTopic, draft }: Props) {
  const [messages, setMessages] = useState(initialMessages);
  const [pinned, setPinned] = useState(initialPinned);
  const [replyTo, setReplyTo] = useState<ChatMessage | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(initialMessages.length >= CHAT_PAGE_SIZE);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [live, setLive] = useState(false);

  const scroller = useRef<HTMLDivElement>(null);
  const stickToBottom = useRef(true);
  const preserveFrom = useRef<number | null>(null);

  const topicsBySlug = useMemo(() => new Map(topics.map((t) => [t.slug, t])), [topics]);
  const byId = useMemo(() => new Map(messages.map((m) => [m.id, m])), [messages]);

  const matchesFilter = useCallback(
    (m: ChatMessage) => !activeTopic || m.mentions.includes(activeTopic.id),
    [activeTopic],
  );

  const upsert = useCallback((m: ChatMessage) => {
    setMessages((prev) => {
      const i = prev.findIndex((x) => x.id === m.id);
      if (i === -1) return [...prev, m].sort((a, b) => a.created_at.localeCompare(b.created_at));
      const next = prev.slice();
      next[i] = m;
      return next;
    });
  }, []);

  const syncPinned = useCallback((m: ChatMessage) => {
    setPinned((prev) => {
      const rest = prev.filter((x) => x.id !== m.id);
      return m.is_pinned ? [m, ...rest].slice(0, 5) : rest;
    });
  }, []);

  // ── Realtime ────────────────────────────────────────────
  useEffect(() => {
    const db = getPublicClient();
    const channel = db
      .channel("community-room")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "chat_messages" },
        (payload) => {
          if (payload.eventType === "DELETE") {
            const id = (payload.old as { id?: string }).id;
            if (!id) return;
            setMessages((prev) => prev.filter((m) => m.id !== id));
            setPinned((prev) => prev.filter((m) => m.id !== id));
            return;
          }
          const m = payload.new as ChatMessage;
          if (matchesFilter(m)) upsert(m);
          if (payload.eventType === "UPDATE") syncPinned(m);
        },
      )
      .subscribe((status) => setLive(status === "SUBSCRIBED"));
    return () => {
      void db.removeChannel(channel);
    };
  }, [matchesFilter, upsert, syncPinned]);

  // ── Scrolling ───────────────────────────────────────────
  useLayoutEffect(() => {
    const el = scroller.current;
    if (!el) return;
    if (preserveFrom.current !== null) {
      el.scrollTop = el.scrollHeight - preserveFrom.current;
      preserveFrom.current = null;
    } else if (stickToBottom.current) {
      el.scrollTop = el.scrollHeight;
    }
  }, [messages]);

  function onScroll() {
    const el = scroller.current;
    if (!el) return;
    stickToBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < 120;
  }

  async function loadOlder() {
    if (!messages.length || loadingOlder) return;
    setLoadingOlder(true);
    const res = await loadOlderAction(messages[0].created_at, activeTopic?.id);
    setLoadingOlder(false);
    if (!res.ok) return setError(res.error);
    if (res.data.length < CHAT_PAGE_SIZE) setHasMore(false);
    if (scroller.current) preserveFrom.current = scroller.current.scrollHeight - scroller.current.scrollTop;
    setMessages((prev) => {
      const seen = new Set(prev.map((m) => m.id));
      return [...res.data.filter((m) => !seen.has(m.id)), ...prev];
    });
  }

  // ── Actions ─────────────────────────────────────────────
  async function send(content: string) {
    setError(null);
    const res = await sendMessageAction(content, replyTo?.id);
    if (!res.ok) {
      setError(res.error);
      return false;
    }
    stickToBottom.current = true;
    if (matchesFilter(res.data)) upsert(res.data);
    setReplyTo(null);
    return true;
  }

  async function remove(m: ChatMessage) {
    if (!confirm("Delete this message?")) return;
    const res = await deleteMessageAction(m.id);
    if (!res.ok) return setError(res.error);
    setMessages((prev) => prev.filter((x) => x.id !== m.id));
    setPinned((prev) => prev.filter((x) => x.id !== m.id));
  }

  /** Returns an error text, or null when the new text was saved. */
  async function edit(m: ChatMessage, content: string): Promise<string | null> {
    const res = await editMessageAction(m.id, content);
    if (!res.ok) return res.error;
    if (matchesFilter(res.data)) upsert(res.data);
    else setMessages((prev) => prev.filter((x) => x.id !== m.id)); // it no longer mentions this channel
    syncPinned(res.data);
    return null;
  }

  async function togglePin(m: ChatMessage) {
    const res = await pinMessageAction(m.id, !m.is_pinned);
    if (!res.ok) return setError(res.error);
    upsert(res.data);
    syncPinned(res.data);
  }

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[260px_minmax(0,1fr)]">
      {/* ── Sidebar ── */}
      <aside className="space-y-6 lg:sticky lg:top-24 lg:self-start">
        <div>
          <p className="label-mono mb-2 px-2">Channels</p>
          <nav className="flex gap-1 overflow-x-auto lg:flex-col">
            <ChannelLink href="/community" active={!activeTopic}>
              <Hash size={15} /> general
            </ChannelLink>
            {(["course", "project"] as const).map((type) => {
              const group = topics.filter((t) => t.type === type);
              if (!group.length) return null;
              return (
                <Fragment key={type}>
                  <p className="label-mono mt-4 mb-1 hidden px-2 lg:block">{type}s</p>
                  {group.map((t) => (
                    <ChannelLink key={t.id} href={channelHref(t)} active={activeTopic?.id === t.id}>
                      <TopicIcon topic={t} />
                      {t.slug}
                    </ChannelLink>
                  ))}
                </Fragment>
              );
            })}
          </nav>
        </div>

        {pinned.length > 0 && (
          <div className="hidden lg:block">
            <p className="label-mono mb-2 flex items-center gap-1.5 px-2">
              <Pin size={11} /> Pinned
            </p>
            <ul className="space-y-2">
              {pinned.map((m) => (
                <li key={m.id} className="rounded-xl border border-border bg-surface p-3 text-sm">
                  <p className="text-xs font-semibold">{m.user_name}</p>
                  <p className="mt-0.5 line-clamp-3 text-muted">{m.content}</p>
                </li>
              ))}
            </ul>
          </div>
        )}
      </aside>

      {/* ── Room ── */}
      <section className="flex h-[calc(100dvh-10rem)] min-h-[480px] flex-col overflow-hidden rounded-3xl border border-border bg-surface">
        <header className="flex items-center justify-between gap-3 border-b border-border px-5 py-3">
          <div className="min-w-0">
            <h1 className="flex items-center gap-1.5 font-semibold">
              <Hash size={16} className="text-accent" />
              {activeTopic ? activeTopic.slug : "general"}
            </h1>
            <p className="truncate text-xs text-muted">
              {activeTopic ? (
                <>
                  Messages mentioning @{activeTopic.slug} ·{" "}
                  <Link href={topicHref(activeTopic)} className="underline">
                    view {activeTopic.type}
                  </Link>
                </>
              ) : (
                "One room for everything. Use @ to tag a course or project."
              )}
            </p>
          </div>
          <span className="flex items-center gap-1.5 text-xs text-muted">
            <span className={cn("h-2 w-2 rounded-full", live ? "bg-ok" : "bg-muted/50")} />
            {live ? "live" : "connecting"}
          </span>
        </header>

        <div ref={scroller} onScroll={onScroll} className="flex-1 overflow-y-auto px-2 py-4">
          {hasMore && messages.length > 0 && (
            <div className="mb-2 flex justify-center">
              <button
                onClick={loadOlder}
                className="flex items-center gap-2 rounded-full border border-border px-3 py-1 text-xs text-muted hover:text-fg"
              >
                {loadingOlder && <Loader2 size={12} className="animate-spin" />}
                Load older messages
              </button>
            </div>
          )}

          {messages.length === 0 ? (
            <div className="grid h-full place-items-center px-6 text-center text-sm text-muted">
              <div>
                <p className="text-base font-medium text-fg">No messages yet</p>
                <p className="mt-1">
                  {activeTopic
                    ? `Be the first to talk about @${activeTopic.slug}.`
                    : "Say hi, ask about a lesson or suggest a feature."}
                </p>
              </div>
            </div>
          ) : (
            messages.map((m, i) => {
              const prev = messages[i - 1];
              const compact =
                !!prev &&
                prev.user_id === m.user_id &&
                !m.reply_to &&
                new Date(m.created_at).getTime() - new Date(prev.created_at).getTime() <
                  GROUP_WINDOW_MS;
              return (
                <MessageItem
                  key={m.id}
                  message={m}
                  parent={m.reply_to ? byId.get(m.reply_to) : undefined}
                  compact={compact}
                  viewer={viewer}
                  topicsBySlug={topicsBySlug}
                  onReply={setReplyTo}
                  onDelete={remove}
                  onEdit={edit}
                  onPin={togglePin}
                />
              );
            })
          )}
        </div>

        <div className="border-t border-border p-3">
          {error && (
            <p className="mb-2 rounded-lg bg-danger/10 px-3 py-2 text-sm text-danger">{error}</p>
          )}
          <Composer
            viewer={viewer}
            topics={topics}
            replyTo={replyTo}
            onCancelReply={() => setReplyTo(null)}
            onSend={send}
            prefix={activeTopic ? `@${activeTopic.slug} ` : ""}
            draft={draft}
          />
        </div>
      </section>
    </div>
  );
}

function ChannelLink({
  href,
  active,
  children,
}: {
  href: string;
  active: boolean;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "flex shrink-0 items-center gap-2 rounded-lg px-2 py-1.5 font-mono text-sm transition",
        active ? "bg-accent-soft text-accent" : "text-muted hover:bg-surface-2 hover:text-fg",
      )}
    >
      {children}
    </Link>
  );
}
