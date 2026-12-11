# Neo Learn: plan

Hands-on learning paths inside Neo. The first path is **AI & Machine Learning**, then **DSA**.
In each path the learner picks **Python or JavaScript**: the concepts are shared and only the code changes.

## Decisions (2026-12-08)

- **Paths:** AI & ML first, DSA later. No C++ or Java paths.
- **Code runs only in the learner's browser, for free.** There is no execution server.
  - Python: Pyodide (WebAssembly), loaded from the jsDelivr CDN. Includes numpy, pandas, scikit-learn and matplotlib.
  - JavaScript: a Web Worker. TensorFlow.js is loaded from the CDN when code uses `tf.`.
  - Anything that cannot run in the browser (for example PyTorch) gets an "Open in Google Colab" link.
- **Hosting:** Vercel Hobby and the Supabase free tier. Lesson pages do almost no server work.
  Vercel Hobby is for non-commercial use only, so paid "Pro" paths would need Vercel Pro.
- **Content:** MDX files in the repo (`src/content/learn`), not the database. See [learn-authoring.md](learn-authoring.md).

## The learning loop (every lesson)

1. **Key terms**: new words in plain language, before anything else.
2. **Explanation**: short, with examples, "why this matters" and common mistakes.
3. **Try it**: editable, runnable examples.
4. **Quick check**: 3 to 5 questions with explanations.
5. **Practice**: easy, medium and hard tasks checked by tests, with a hint ladder.
   The solution unlocks after 3 checks; opening it before solving marks the task "solution seen".
6. **Build**: a mini project closes each module.

## AI & ML syllabus

| # | Module | Status |
|---|---|---|
| 0 | Start here (how the course works; AI vs ML vs deep learning) | ✅ written |
| 1 | Language basics for ML (values and lists, functions and loops, describing a data point, numeric arrays) + project: class report card | ✅ written |
| 2 | Maths intuition: vectors, dot product and matrices, slope and derivatives, probability basics + project: tiny similarity search | ✅ written |
| 3 | Working with data: loading (CSV), cleaning, exploring + project: rent explorer | ✅ written |
| 4 | What is ML: features and labels, train/test, overfitting, workflow + project: nearest-neighbour baseline | ✅ written |
| 5 | Linear regression: a line that fits, loss functions, gradient descent, with a library + project: house price predictor | ✅ written |
| 6 | Classification: logistic regression, kNN, decision trees, random forests and boosting + project: spam classifier | ✅ written |
| 7 | Measuring a model: confusion matrix, precision/recall, cross-validation, regularisation and tuning + project: compare three models | ✅ written |
| 8 | Unsupervised: k-means, PCA + project: customer segments | ✅ written |
| 9 | Neural networks: neuron, layers, backprop, with a library, CNNs + project: digit recogniser | ✅ written |
| 10 | AI and LLMs: embeddings, transformers, prompting, RAG, responsible AI + project: search your notes | ✅ written |

Mini projects: class report card, similarity search, dataset exploration, nearest-neighbour baseline,
house price predictor, spam classifier, model comparison, customer segments, digit recogniser, note search.

## DSA syllabus

| # | Module | Status |
|---|---|---|
| 1 | Foundations: Big-O, how to attack a new question, how to practice | ✅ written |
| 2 | Arrays and hashing: arrays, hash maps and sets, two pointers, sliding window, prefix sums, maximum subarray (Kadane) | ✅ written |
| 2b | Bit manipulation: bit basics | outline only |
| 3 | Searching and sorting: binary search, simple sorts, merge sort | ✅ written |
| 4 | Stacks and queues: stacks, queues, monotonic stack patterns | ✅ written |
| 5 | Linked lists: nodes, insert and delete, reversing, slow and fast pointers | ✅ written |
| 6 | Recursion: recursion basics, backtracking | ✅ written |
| 7 | Trees: binary trees, binary search trees, tries | tries: outline only, rest ✅ written |
| 8 | Heaps: heaps and priority queues | ✅ written |
| 9 | Graphs: graph basics, BFS and DFS, Union-Find, topological sort, Dijkstra, minimum spanning tree | graph basics / BFS-DFS / Union-Find / topological sort / Dijkstra ✅ written, minimum spanning tree outline only |
| 10 | Greedy: greedy choices | ✅ written |
| 11 | Dynamic programming: memoization, DP tables, named DP patterns (knapsack, LIS, LCS, edit distance, coin change) | named patterns: outline only, rest ✅ written |
| 12 | Strings: pattern matching (KMP, Rabin-Karp) | outline only |
| 13 | Design problems: LRU cache, min stack and friends | outline only |
| 14 | Solving problems: which pattern is this, mixed practice | ✅ written |

Every DSA lesson: key terms, an everyday picture, a step-by-step animation, a cost table, a quiz,
three tasks (the hard one has a speed test), and an "In short" recap.
The two lessons in "Solving problems" differ on purpose: one is a pattern quiz, the other is ten problems
with the method hidden. "Outline only" modules exist in `track.ts` with `ready: false`, so they already
show as "Soon" in the live course instead of only living in this doc.

## SQL syllabus

SQL is its own language, so the track has one variant (`sql`) and no Python/JavaScript switch.
The code runs in the browser with sql.js (SQLite as WebAssembly, about 1 MB from the jsDelivr CDN, loaded only on SQL lessons).
All lessons share one sample online shop (`customers`, `products`, `orders`, `order_items`, `employees`).

| # | Module | Status |
|---|---|---|
| 1 | Reading data: first query, WHERE, sorting and limits | ✅ 3 lessons written. Still to write: NULLs and the project "the shop owner's report" (the free project) |
| 2 | Summarising: aggregates, GROUP BY, HAVING, dates and text + project: sales dashboard | outline only |
| 3 | Combining tables: keys, INNER JOIN, LEFT JOIN, many tables and self joins + project: order history | outline only |
| 4 | Changing data: INSERT, UPDATE and DELETE, CREATE TABLE + project: library database | outline only |
| 5 | Harder questions: subqueries, CTEs, window functions, CASE + project: customer ranking | outline only |
| 6 | Design and speed: table design, indexes and EXPLAIN, interview questions | outline only |

Projects after the first are Premium (`premium: true` in `track.ts`), same as the ML track.

## Phases

| Phase | What ships | Status |
|---|---|---|
| **1. Foundation** | MDX content system, `/learn` catalog, path and lesson pages, Python/JS runners, Try it, quizzes, graded tasks with hints, guest progress (localStorage) | ✅ done |
| **2. Accounts** | Progress synced to the account when signed in (guest progress merged on sign-in), `/learn/me` dashboard, streaks, activity calendar | ✅ done |
| **3. ML content** | Finish module 1 and its project, then modules 2–4. Matplotlib output in the Python runner | lessons done: modules 1–4 and their projects. Matplotlib output still to do |
| **4. Retention** | Spaced review of key terms and missed questions, placement check, roadmap view, glossary with hover definitions | |
| **5. DSA path** | Step-by-step visualisers (`<ArrayTrace>`), auto-graded problems with speed tests | 29 lessons open across the original 12 modules; Bit manipulation, Tries, Topological sort, Dijkstra, MST, named DP patterns, Strings and Design problems added as "Soon" — see "DSA syllabus" |
| **5b. SQL path** | `sql` variant, sql.js worker, checker that compares query results, 3 lessons of module 1 | module 1 started: see "SQL syllabus" |
| **6. Extras** | Course channels in the community room, certificates, optional AI tutor (paid API, off by default) | course channels done: `@ml` / `@dsa` tags, a preview on each course page, lessons link there with their name filled in |

## How progress is saved (Phase 2)

- **The browser copy is what the UI reads** (`localStorage`), so everything is instant and works for guests.
- **Signed in:** `<ProgressSync>` (mounted in `src/app/learn/layout.tsx`) sends the browser copy to
  `syncLearnProgressAction`. The server merges it into the account copy and returns the result, which is merged back into the browser.
  This happens on sign-in (so guest progress moves to the account), about 1.5 seconds after each change, and when the tab is hidden.
- **One row per learner:** `learn_progress (user_id, data jsonb)`, created by `supabase/migrations/0002_learn_progress.sql`.
  RLS is on with no policies, so only the server (secret key, after the Clerk check) can read or write it.
  The action uses Clerk's `auth()` (session token only), not `currentUser()`, so syncing makes no calls to Clerk's API.
- **Merging never loses work** (`mergeProgress` in `progress-model.ts`): solved stays solved, the best quiz score wins,
  the most attempts win, and for everything else the newest change wins (so "mark as not done" syncs too).
- **Sign-out** removes the account's copy from the browser. A browser that holds another account's data never uploads it.
- **Limits:** 20,000 characters of saved code per task, 400 days of activity, 1 MB per learner.
- **Streaks** use the learner's own time zone. An activity is a lesson completed, a task checked or a quiz finished.
