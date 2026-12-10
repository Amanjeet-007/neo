"use client";

import { closeBrackets, closeBracketsKeymap } from "@codemirror/autocomplete";
import { defaultKeymap, history, historyKeymap, indentWithTab } from "@codemirror/commands";
import { javascript } from "@codemirror/lang-javascript";
import { python } from "@codemirror/lang-python";
import { SQLite, sql } from "@codemirror/lang-sql";
import { bracketMatching, indentOnInput, indentUnit, syntaxHighlighting } from "@codemirror/language";
import { EditorState } from "@codemirror/state";
import { EditorView, drawSelection, highlightActiveLine, keymap, lineNumbers } from "@codemirror/view";
import { classHighlighter } from "@lezer/highlight";
import { useEffect, useRef } from "react";
import type { VariantId } from "../learn.types";

const theme = EditorView.theme({
  "&": { backgroundColor: "transparent", fontSize: "13.5px" },
  "&.cm-focused": { outline: "none" },
  ".cm-scroller": { fontFamily: "var(--font-mono)", lineHeight: "1.65" },
  ".cm-content": { caretColor: "var(--accent)", padding: "12px 0" },
  ".cm-cursor": { borderLeftColor: "var(--accent)", borderLeftWidth: "2px" },
  ".cm-gutters": {
    backgroundColor: "transparent",
    border: "none",
    color: "var(--muted)",
    opacity: "0.6",
  },
  ".cm-activeLine": { backgroundColor: "color-mix(in srgb, var(--fg) 4%, transparent)" },
  ".cm-activeLineGutter": { backgroundColor: "transparent" },
  "&.cm-focused .cm-selectionBackground, .cm-selectionBackground": {
    backgroundColor: "color-mix(in srgb, var(--accent) 25%, transparent) !important",
  },
  ".cm-matchingBracket": { backgroundColor: "color-mix(in srgb, var(--accent) 20%, transparent)" },
});

/**
 * Editable code. Uncontrolled: it starts from `initial`; to replace the text
 * (reset, show solution) give it a new React `key`.
 */
export function CodeEditor({
  lang,
  initial,
  onChange,
  onRun,
  onFocus,
  label,
}: {
  lang: VariantId;
  initial: string;
  onChange?: (code: string) => void;
  /** Ctrl/Cmd + Enter */
  onRun?: () => void;
  onFocus?: () => void;
  label: string;
}) {
  const host = useRef<HTMLDivElement>(null);
  const handlers = useRef({ onChange, onRun, onFocus });

  useEffect(() => {
    handlers.current = { onChange, onRun, onFocus };
  });

  useEffect(() => {
    if (!host.current) return;
    const view = new EditorView({
      parent: host.current,
      state: EditorState.create({
        doc: initial,
        extensions: [
          lineNumbers(),
          history(),
          drawSelection(),
          indentOnInput(),
          bracketMatching(),
          closeBrackets(),
          highlightActiveLine(),
          indentUnit.of(lang === "python" ? "    " : "  "),
          EditorState.tabSize.of(lang === "python" ? 4 : 2),
          syntaxHighlighting(classHighlighter),
          lang === "python" ? python() : lang === "sql" ? sql({ dialect: SQLite }) : javascript(),
          keymap.of([
            {
              key: "Mod-Enter",
              run: () => {
                handlers.current.onRun?.();
                return true;
              },
            },
            ...closeBracketsKeymap,
            ...defaultKeymap,
            ...historyKeymap,
            indentWithTab,
          ]),
          EditorView.contentAttributes.of({ "aria-label": label }),
          EditorView.updateListener.of((u) => {
            if (u.docChanged) handlers.current.onChange?.(u.state.doc.toString());
            if (u.focusChanged && u.view.hasFocus) handlers.current.onFocus?.();
          }),
          theme,
        ],
      }),
    });
    return () => view.destroy();
    // The editor is created once; `initial` changes are applied by remounting with a new key.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lang]);

  return <div ref={host} className="min-h-[3rem] overflow-hidden" />;
}
