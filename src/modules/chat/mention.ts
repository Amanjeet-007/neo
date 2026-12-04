/**
 * Pure helpers shared by server (extract mentions) and client (render/autocomplete).
 * A mention is `@slug`, e.g. "@step-stack add dark mode".
 */
export const MENTION_REGEX = /@([a-z0-9]+(?:-[a-z0-9]+)*)/gi;
const URL_REGEX = /(https?:\/\/[^\s<]+[^\s<.,:;"')\]!?])/g;

export function extractMentionSlugs(text: string): string[] {
  const slugs = new Set<string>();
  for (const m of text.matchAll(MENTION_REGEX)) slugs.add(m[1].toLowerCase());
  return [...slugs];
}

export type Segment =
  | { type: "text"; value: string }
  | { type: "mention"; value: string; slug: string }
  | { type: "link"; value: string };

export function tokenize(text: string): Segment[] {
  const out: Segment[] = [];
  // split on URLs first, then mentions inside text parts
  for (const part of text.split(URL_REGEX)) {
    if (!part) continue;
    if (/^https?:\/\//.test(part)) {
      out.push({ type: "link", value: part });
      continue;
    }
    let last = 0;
    for (const m of part.matchAll(MENTION_REGEX)) {
      const idx = m.index ?? 0;
      // ignore emails like a@b.com
      if (idx > 0 && /[a-z0-9._%+-]/i.test(part[idx - 1])) continue;
      if (idx > last) out.push({ type: "text", value: part.slice(last, idx) });
      out.push({ type: "mention", value: m[0], slug: m[1].toLowerCase() });
      last = idx + m[0].length;
    }
    if (last < part.length) out.push({ type: "text", value: part.slice(last) });
  }
  return out;
}

/** Returns the partial `@query` right before the caret, or null. */
export function activeMentionQuery(text: string, caret: number): string | null {
  const before = text.slice(0, caret);
  const m = before.match(/(^|\s)@([a-z0-9-]*)$/i);
  return m ? m[2].toLowerCase() : null;
}
