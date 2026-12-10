import { classHighlighter, highlightCode } from "@lezer/highlight";
import { parser as jsParser } from "@lezer/javascript";
import { parser as pyParser } from "@lezer/python";
import { SQLite, sql } from "@codemirror/lang-sql";
import { isValidElement, type ReactNode } from "react";
import type { VariantId } from "./learn.types";

const sqlParser = sql({ dialect: SQLite }).language.parser;

/** "py" | "python" → python, "js" | "javascript" → javascript, "sql" → sql, anything else → null */
export function normalizeLang(lang: string | undefined | null): VariantId | null {
  if (!lang) return null;
  const l = lang.toLowerCase();
  if (l === "py" || l === "python") return "python";
  if (l === "js" || l === "javascript" || l === "jsx") return "javascript";
  if (l === "sql") return "sql";
  return null;
}

/**
 * Syntax highlighting on the server. Same parser and token classes (tok-*) as
 * the CodeMirror editor, so static and editable code look identical.
 */
export function highlight(code: string, lang: string | undefined | null): ReactNode[] {
  const variant = normalizeLang(lang);
  if (!variant) return [code];
  const parser = variant === "python" ? pyParser : variant === "sql" ? sqlParser : jsParser;
  const out: ReactNode[] = [];
  let line: ReactNode[] = [];
  let key = 0;
  highlightCode(
    code,
    parser.parse(code),
    classHighlighter,
    (text, classes) => {
      line.push(classes ? <span key={key++} className={classes}>{text}</span> : text);
    },
    () => {
      out.push(...line, "\n");
      line = [];
    },
  );
  out.push(...line);
  return out;
}

export type CodeBlockData = { lang: string | null; code: string };

/**
 * Reads fenced code blocks out of MDX children.
 * A fence compiles to <pre><code className="language-x">text</code></pre>.
 */
export function codeBlocks(children: ReactNode): CodeBlockData[] {
  const blocks: CodeBlockData[] = [];
  const visit = (node: ReactNode) => {
    if (Array.isArray(node)) return node.forEach(visit);
    if (!isValidElement<{ children?: ReactNode; className?: string }>(node)) return;
    const inner = node.props.children;
    if (isValidElement<{ children?: ReactNode; className?: string }>(inner) && typeof inner.props.children === "string") {
      const lang = inner.props.className?.match(/language-(\S+)/)?.[1] ?? null;
      blocks.push({ lang, code: inner.props.children.replace(/\n$/, "") });
      return;
    }
    visit(inner);
  };
  visit(children);
  return blocks;
}

/**
 * The block written in the learner's language. A block with no language
 * (e.g. plain text output) is shared by every language.
 */
export function pickBlock(blocks: CodeBlockData[], variant: VariantId): CodeBlockData | null {
  return (
    blocks.find((b) => normalizeLang(b.lang) === variant) ??
    blocks.find((b) => normalizeLang(b.lang) === null) ??
    null
  );
}
