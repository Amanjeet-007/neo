import { AlertTriangle, Bug, Info, Lightbulb, ListChecks, Target } from "lucide-react";
import type { MDXComponents } from "mdx/types";
import { Children, isValidElement, type ReactElement, type ReactNode } from "react";
import { slugify } from "@/lib/utils";
import { codeBlocks, highlight, normalizeLang, pickBlock, type CodeBlockData } from "../code";
import { VARIANTS, type TaskLevel, type VariantId } from "../learn.types";
import { progressKey } from "../progress/progress-keys";
import { savedOutput } from "../saved-outputs";
import { ArrayTrace } from "./array-trace";
import { Quiz, type QuizQuestion } from "./quiz";
import { TaskCard } from "./task-card";
import { TryIt } from "./try-it";
import { ForVariant, LangLabel } from "./variant";

/**
 * The building blocks lesson authors use in MDX. See docs/learn-authoring.md.
 *
 * A lesson is rendered once with both languages in it. Every part that differs
 * per language goes through <ForVariant>, which shows the current language on
 * the client. Switching language then only re-renders those parts.
 */

type Ctx = { track: string; lesson: string; /** the languages the track is taught in */ variants: VariantId[] };

/** Builds the node for each of the track's languages. */
const perVariant = (variants: VariantId[], build: (v: VariantId) => ReactNode) =>
  Object.fromEntries(variants.map((v) => [v, build(v)])) as Record<VariantId, ReactNode>;

export function CodeView({ code, lang, caption }: { code: string; lang: string | null; caption?: string }) {
  const label = caption ?? (normalizeLang(lang) ? VARIANTS[normalizeLang(lang)!].label : lang);
  return (
    <figure className="not-prose my-5 overflow-hidden rounded-2xl border border-border bg-surface">
      {label && <figcaption className="label-mono border-b border-border px-4 py-2">{label}</figcaption>}
      <pre className="overflow-x-auto px-4 py-3 font-mono text-[13.5px] leading-relaxed">
        <code>{highlight(code, lang)}</code>
      </pre>
    </figure>
  );
}

// Markers used inside <Task>. They are read by Task and never rendered themselves.
function Starter() {
  return null;
}
function Tests() {
  return null;
}
function Hint() {
  return null;
}
function Solution() {
  return null;
}

const CALLOUTS = {
  tip: { icon: Lightbulb, label: "Tip", className: "border-ok/40 bg-ok/5" },
  note: { icon: Info, label: "Note", className: "border-border bg-surface" },
  warning: { icon: AlertTriangle, label: "Careful", className: "border-warn/40 bg-warn/5" },
  mistake: { icon: Bug, label: "Common mistake", className: "border-danger/40 bg-danger/5" },
  why: { icon: Target, label: "Why this matters", className: "border-accent/40 bg-accent-soft/40" },
  recap: { icon: ListChecks, label: "In short", className: "border-fg/20 bg-surface-2/60" },
} as const;

type QuizInput = Omit<QuizQuestion, "codeView"> & { code?: string | Partial<Record<VariantId, string>> };

export function lessonComponents({ track, lesson, variants }: Ctx): MDXComponents {
  return {
    /** A fenced code block. Shown only to learners of its language (or to everyone if it has none). */
    pre({ children }) {
      const [block] = codeBlocks(<pre>{children}</pre>);
      if (!block) return <pre>{children}</pre>;
      const view = <CodeView code={block.code} lang={block.lang} />;
      const blockLang = normalizeLang(block.lang);
      return blockLang ? <ForVariant {...{ [blockLang]: view }} /> : view;
    },

    /** Only shown to Python learners */
    Py: ({ children }: { children: ReactNode }) => <ForVariant python={children} />,
    /** Only shown to JavaScript learners */
    Js: ({ children }: { children: ReactNode }) => <ForVariant javascript={children} />,
    /** Inline language name: "Python" or "JavaScript" */
    Lang: LangLabel,

    /** Runnable example. Put one fence per language inside. */
    Run({ children, title }: { children: ReactNode; title?: string }) {
      const blocks = codeBlocks(children);
      const view = (block: CodeBlockData | null) => {
        if (!block) return null;
        const runAs = normalizeLang(block.lang);
        if (!runAs) return <CodeView code={block.code} lang={block.lang} caption={title} />;
        const code = block.code.replace(/\r\n/g, "\n");
        return <TryIt lang={runAs} code={code} title={title} saved={savedOutput(runAs, code)} />;
      };
      // Same for every language: no need to switch anything.
      if (blocks.every((b) => normalizeLang(b.lang) === null)) return view(blocks[0] ?? null);
      return <ForVariant {...perVariant(variants, (v) => view(pickBlock(blocks, v)))} />;
    },

    /** Step-by-step animation of an algorithm on an array */
    ArrayTrace,

    KeyTerms({ terms }: { terms: { term: string; def: string }[] }) {
      return (
        <section className="not-prose my-8 rounded-2xl border border-border bg-surface p-5">
          <p className="label-mono mb-3">
            <span className="text-accent">●</span> Key terms
          </p>
          <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
            {terms.map((t) => (
              <div key={t.term}>
                <dt className="font-semibold">{t.term}</dt>
                <dd className="text-sm text-muted">{t.def}</dd>
              </div>
            ))}
          </dl>
        </section>
      );
    },

    Callout({ type = "note", title, children }: { type?: keyof typeof CALLOUTS; title?: string; children: ReactNode }) {
      const c = CALLOUTS[type];
      const Icon = c.icon;
      return (
        <aside className={`not-prose my-6 rounded-2xl border px-5 py-4 ${c.className}`}>
          <p className="mb-1 flex items-center gap-2 text-sm font-semibold">
            <Icon size={15} /> {title ?? c.label}
          </p>
          <div className="lesson-prose text-[15px]">{children}</div>
        </aside>
      );
    },

    Quiz({ id = "check", title = "Check your understanding", questions }: { id?: string; title?: string; questions: QuizInput[] }) {
      const prepared: QuizQuestion[] = questions.map(({ code, ...q }) => {
        const view = (v: VariantId) => {
          const source = typeof code === "string" ? code : code?.[v];
          return source ? (
            <pre className="overflow-x-auto bg-surface-2/50 px-4 py-3 font-mono text-[13px] leading-relaxed">
              <code>{highlight(source, v)}</code>
            </pre>
          ) : null;
        };
        // The quiz itself keeps its answers when the language changes; only the code inside switches.
        return { ...q, codeView: code ? <ForVariant {...perVariant(variants, view)} /> : undefined };
      });
      return <Quiz progressId={progressKey.quiz(track, lesson, id)} title={title} questions={prepared} />;
    },

    /** A graded practice task. Children: description, <Starter>, <Tests>, <Hint>…, <Solution>. */
    Task({ title, level = "easy", id, children }: { title: string; level?: TaskLevel; id?: string; children: ReactNode }) {
      const description: ReactNode[] = [];
      const hints: ReactNode[] = [];
      let starters: CodeBlockData[] = [];
      let tests: CodeBlockData[] = [];
      let solutions: CodeBlockData[] = [];

      for (const child of Children.toArray(children)) {
        if (!isValidElement(child)) {
          if (typeof child === "string" && child.trim()) description.push(child);
          continue;
        }
        const el = child as ReactElement<{ children?: ReactNode }>;
        if (el.type === Starter) starters = codeBlocks(el.props.children);
        else if (el.type === Tests) tests = codeBlocks(el.props.children);
        else if (el.type === Solution) solutions = codeBlocks(el.props.children);
        else if (el.type === Hint) hints.push(<div key={hints.length}>{el.props.children}</div>);
        else description.push(el);
      }

      const taskId = id ?? slugify(title);
      // One card per language, each with its own saved progress. Switching language swaps the card.
      const card = (v: VariantId) => {
        const test = pickBlock(tests, v)?.code ?? null;
        if (test === null) {
          return (
            <aside className="not-prose my-6 rounded-2xl border border-dashed border-border px-5 py-4 text-sm text-muted">
              The task “{title}” is not available in {VARIANTS[v].label} yet.
            </aside>
          );
        }
        const solution = pickBlock(solutions, v)?.code ?? null;
        return (
          <TaskCard
            progressId={progressKey.task(track, lesson, taskId, v)}
            level={level}
            title={title}
            description={description}
            lang={v}
            starter={pickBlock(starters, v)?.code ?? ""}
            tests={test}
            hints={hints}
            solution={solution}
            solutionView={
              solution ? (
                <pre className="overflow-x-auto px-4 py-3 font-mono text-[13.5px] leading-relaxed">
                  <code>{highlight(solution, v)}</code>
                </pre>
              ) : null
            }
          />
        );
      };
      return <ForVariant {...perVariant(variants, card)} />;
    },
    Starter,
    Tests,
    Hint,
    Solution,
  };
}
