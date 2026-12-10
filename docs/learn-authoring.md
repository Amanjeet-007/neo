# Writing a lesson

Lessons are MDX files: Markdown plus a few components. One file serves both languages.

## Add a lesson

1. Write `src/content/learn/<track>/lessons/<lesson-slug>.mdx`.
2. In `src/content/learn/<track>/track.ts`, find the lesson and set `ready: true` (or add it).
3. Open `/learn/<track>/python/<lesson-slug>` and `/learn/<track>/javascript/<lesson-slug>`.

The title, summary and minutes come from `track.ts`, so don't repeat the title in the MDX.
Start the file with the introduction.

## Two languages in one file

A code fence in the *other* language is hidden, so write both, one after the other:

````mdx
```python
print("hi")
```

```js
console.log("hi");
```
````

A fence with no language, or with a language like `text`, is shown to everyone.
For prose that differs, wrap it in `<Py>…</Py>` or `<Js>…</Js>`. `<Lang />` prints "Python" or "JavaScript".

The page is rendered once with both languages; the Python/JavaScript switch only changes the URL on the client,
and only these language-specific parts (fences, `<Py>`/`<Js>`, `<Run>`, `<Task>`, quiz code) swap. Everything else stays on
the page untouched. When you add a component whose output depends on the language, wrap it in `<ForVariant>`
(`src/modules/learn/components/variant.tsx`) instead of reading the language on the server.

## Components

| Component | Use |
|---|---|
| `<KeyTerms terms={[{ term: "Model", def: "…" }]} />` | Put this first in every lesson. |
| `<Run title="…">` + fences + `</Run>` | Editable, runnable example. |
| `<Callout type="tip \| note \| warning \| mistake \| why \| recap" title="…">` | Side notes. `mistake` is for common mistakes and `why` for "why this matters". End every lesson with `type="recap"` (titled "In short" unless you give a title): 3–5 bullets. |
| `<ArrayTrace title="…" steps={…} />` | Step-by-step animation of an algorithm on a list (Back, Next, Play). See below. |
| `<Quiz questions={[…]} />` | Quick check. Each question: `q`, `options`, `answer` (index), `why`, and optional `code` (a string, or `{ python, javascript }`). Write an option in backticks to show it as code. Add `id="…"` if a lesson has two quizzes. |
| `<Task title="…" level="easy \| medium \| hard">` | Graded practice. See below. |

### ArrayTrace

Build the steps at the top of the file with a small function, so the picture always matches the code:

```mdx
export const findSteps = (() => {
  const array = [4, 8, 1, 9];
  const steps = [];
  for (let i = 0; i < array.length; i++) {
    steps.push({ array, pointers: { i }, active: [i], done: [...Array(i).keys()], note: `Look at ${array[i]}.` });
  }
  return steps;
})();

<ArrayTrace title="Searching one by one" steps={findSteps} />
```

Each step: `array` (numbers or strings), `note` (one or two plain sentences), and optionally
`pointers` (`{ L: 0, R: 5 }`, drawn above cells), `active`, `done`, `found`, `dim` (lists of indexes) and
`vars` (`{ target: 10 }`). If the code changes the array, push a copy (`[...array]`) in each step.

### Task

```mdx
<Task title="Write a mean function" level="easy">

What to do, in Markdown.

<Starter>   fences: code the learner starts from   </Starter>
<Tests>     fences: checks run after their code    </Tests>
<Hint>      one hint; repeat for more, easiest first </Hint>
<Solution>  fences: one correct answer             </Solution>

</Task>
```

- Tests run in the **same scope** as the learner's code, so they can call the learner's functions.
- Python: `assert condition, "message"`. JavaScript: `assert(condition, "message")`.
  The message is what the learner sees, so say what was returned and what was expected.
- Test the edge cases you mention in the description (empty list, equal values…).
- If a task has no `<Tests>` fence for a language, it shows "not available in that language yet".
- A **speed test** (hard tasks): time the call (`time.perf_counter()` / `performance.now()`) on a list big enough
  that the slow answer misses the limit by 5× or more, and say so in the message ("Correct, but too slow…").
- The task id comes from the title. **Renaming a task resets saved progress** for it, unless you pin the old id with `id="…"`.

## SQL lessons

The SQL track has one language, so write only ```` ```sql ```` fences (no Python or JavaScript pairs) and no `<Py>` / `<Js>`.

- Every run starts from a fresh copy of the same sample shop, so INSERT, UPDATE and DELETE never leak into the next run.
  The tables are in `public/learn/sql-core.js` (`SEED_SQL`): `customers`, `products`, `orders`, `order_items`, `employees`.
  Keep the table list in the first lesson in step with it.
- A `<Run>` prints every result set as a text table.
- A task's `<Tests>` is **SQL, not asserts**:
  - *Query task:* write the correct query. The learner's last result is compared with its result. Column names
    (case ignored) and values have to match. Add the line `-- ordered` first if the row order must match too.
  - *State task* (INSERT, UPDATE, DELETE, CREATE): write the correct statements, then a line `-- check`, then a SELECT.
    The check runs after the learner's code and after the correct statements, each on fresh data, and the results are compared.
  - If a task needs a particular column name, say so in the description.
- Check your lessons with `node scripts/learn-check-sql.mjs`: every example must run, every starter must fail its
  tests and every solution must pass. This only proves the checker logic. After changing the worker or the sql.js version,
  also run a lesson in a real browser.

## Mini projects

A module's project is a normal lesson in that module. Set `project.lesson` to its slug in `track.ts`:
the path page then hides it from the lesson list and links to it from the module's "Mini project" box.

## MDX gotchas

- Put a blank line after an opening tag and before a closing one when the content is Markdown.
- In normal text, `{` and `<` start code. Write them inside backticks, as in `` `{}` ``.
- Code fences must start at the beginning of the line (no indentation), even inside components.
- Keep files with LF line endings.

## Before you publish

After adding or changing a `<Run>` example, save its output with `pnpm learn:outputs` and commit
`src/content/learn/outputs.json`. The lesson shows that output while the code is unchanged. If you forget,
the example still works: it just runs in the browser.

Run every example, then for each task check that the starter fails and the solution passes, in **both** languages.
