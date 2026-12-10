/* SQL engine for Neo Learn: sample data, running queries and checking a task's answer.
 * Plain JavaScript with no worker or page globals, so it runs in the browser worker
 * (public/learn/sql-worker.js) and in Node (scripts/learn-check-sql.mjs) the same way.
 *
 * It needs sql.js (SQLite compiled to WebAssembly). The caller loads that and passes it in:
 *   const runner = createSqlRunner(SQL);
 *   const result = runner.run(code, tests, emit)   // emit(kind: "stdout" | "stderr", text)
 *   result: { ok: true } | { ok: false, stage: "code" | "tests", error }
 *
 * Every run starts from a fresh copy of the sample data, so INSERT / UPDATE / DELETE
 * in one run never affects the next one.
 */

/** The tables every lesson uses. Keep docs/learn-authoring.md ("SQL lessons") in step with this. */
const SEED_SQL = `
CREATE TABLE customers (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  city TEXT NOT NULL,
  joined_on TEXT NOT NULL
);
INSERT INTO customers VALUES
  (1, 'Aarav Sharma', 'Delhi', '2024-01-15'),
  (2, 'Diya Patel', 'Mumbai', '2024-02-03'),
  (3, 'Rohan Mehta', 'Bengaluru', '2024-02-20'),
  (4, 'Ananya Iyer', 'Chennai', '2024-03-11'),
  (5, 'Kabir Singh', 'Delhi', '2024-04-02'),
  (6, 'Meera Nair', 'Kochi', '2024-04-18'),
  (7, 'Vihaan Gupta', 'Mumbai', '2024-05-07'),
  (8, 'Isha Reddy', 'Hyderabad', '2024-05-29'),
  (9, 'Arjun Verma', 'Bengaluru', '2024-06-14'),
  (10, 'Saanvi Joshi', 'Pune', '2024-07-01'),
  (11, 'Reyansh Das', 'Kolkata', '2024-07-22'),
  (12, 'Tara Kapoor', 'Delhi', '2024-08-09');

CREATE TABLE products (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  price INTEGER NOT NULL
);
INSERT INTO products VALUES
  (1, 'Notebook', 'Stationery', 120),
  (2, 'Gel Pen Pack', 'Stationery', 90),
  (3, 'Desk Lamp', 'Home', 899),
  (4, 'Water Bottle', 'Home', 450),
  (5, 'Backpack', 'Bags', 1499),
  (6, 'Laptop Sleeve', 'Bags', 799),
  (7, 'Wireless Mouse', 'Electronics', 699),
  (8, 'Headphones', 'Electronics', 1999),
  (9, 'Phone Stand', 'Electronics', 349),
  (10, 'Python Cookbook', 'Books', 650),
  (11, 'SQL Basics', 'Books', 399),
  (12, 'Sticky Notes', 'Stationery', 60);

CREATE TABLE orders (
  id INTEGER PRIMARY KEY,
  customer_id INTEGER NOT NULL REFERENCES customers(id),
  ordered_on TEXT NOT NULL,
  status TEXT NOT NULL,
  delivered_on TEXT
);
INSERT INTO orders (id, customer_id, ordered_on, status) VALUES
  (1, 1, '2024-09-01', 'delivered'),
  (2, 2, '2024-09-03', 'delivered'),
  (3, 1, '2024-09-10', 'delivered'),
  (4, 3, '2024-09-12', 'cancelled'),
  (5, 4, '2024-09-15', 'delivered'),
  (6, 5, '2024-09-18', 'shipped'),
  (7, 2, '2024-09-21', 'delivered'),
  (8, 6, '2024-09-25', 'delivered'),
  (9, 7, '2024-09-28', 'pending'),
  (10, 3, '2024-10-02', 'delivered'),
  (11, 8, '2024-10-05', 'shipped'),
  (12, 1, '2024-10-09', 'delivered'),
  (13, 9, '2024-10-12', 'cancelled'),
  (14, 4, '2024-10-17', 'delivered'),
  (15, 10, '2024-10-20', 'delivered'),
  (16, 5, '2024-10-26', 'pending'),
  (17, 7, '2024-11-02', 'delivered'),
  (18, 2, '2024-11-08', 'delivered'),
  (19, 8, '2024-11-15', 'delivered'),
  (20, 6, '2024-11-20', 'shipped');
UPDATE orders SET delivered_on = date(ordered_on, '+3 days') WHERE status = 'delivered';

CREATE TABLE order_items (
  order_id INTEGER NOT NULL REFERENCES orders(id),
  product_id INTEGER NOT NULL REFERENCES products(id),
  quantity INTEGER NOT NULL
);
INSERT INTO order_items VALUES
  (1, 1, 3), (1, 2, 2),
  (2, 5, 1), (2, 4, 1),
  (3, 7, 1), (3, 9, 2),
  (4, 8, 1),
  (5, 10, 1), (5, 11, 1),
  (6, 3, 1),
  (7, 6, 1), (7, 1, 5),
  (8, 8, 1), (8, 9, 1),
  (9, 4, 2),
  (10, 11, 2), (10, 12, 4),
  (11, 7, 1),
  (12, 8, 1), (12, 2, 3),
  (13, 5, 1),
  (14, 3, 1), (14, 4, 1),
  (15, 10, 1), (15, 1, 2),
  (16, 6, 1),
  (17, 9, 3), (17, 7, 1),
  (18, 2, 4), (18, 12, 6),
  (19, 5, 1), (19, 11, 1),
  (20, 1, 2), (20, 10, 2);

CREATE TABLE employees (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  department TEXT NOT NULL,
  salary INTEGER NOT NULL,
  manager_id INTEGER REFERENCES employees(id)
);
INSERT INTO employees VALUES
  (1, 'Neha Kulkarni', 'Management', 150000, NULL),
  (2, 'Rahul Bose', 'Engineering', 120000, 1),
  (3, 'Priya Menon', 'Engineering', 95000, 2),
  (4, 'Sameer Khan', 'Engineering', 88000, 2),
  (5, 'Kavya Rao', 'Sales', 80000, 1),
  (6, 'Nikhil Jain', 'Sales', 62000, 5),
  (7, 'Pooja Desai', 'Sales', 58000, 5),
  (8, 'Aditya Roy', 'HR', 70000, 1),
  (9, 'Sneha Pillai', 'HR', 52000, 8),
  (10, 'Imran Ali', 'Engineering', 105000, 2);
`;

const MAX_PRINTED_ROWS = 100;

function createSqlRunner(SQL) {
  const fresh = () => {
    const db = new SQL.Database();
    db.exec(SEED_SQL);
    return db;
  };

  /** Runs every statement in `code`. Returns the result set of each statement that returns columns. */
  function execute(db, code) {
    const sets = [];
    for (const stmt of db.iterateStatements(code)) {
      const columns = stmt.getColumnNames();
      if (columns.length === 0) {
        stmt.step(); // INSERT, UPDATE, CREATE …
        continue;
      }
      const rows = [];
      while (stmt.step()) rows.push(stmt.get());
      sets.push({ columns, rows });
    }
    return sets;
  }

  // ── Showing results ──────────────────────────────────────

  const show = (v) => (v === null ? "NULL" : v instanceof Uint8Array ? "<blob>" : String(v));

  function table({ columns, rows }) {
    const printed = rows.slice(0, MAX_PRINTED_ROWS);
    const cells = printed.map((r) => r.map(show));
    const widths = columns.map((c, i) => Math.max(c.length, ...cells.map((r) => r[i].length)));
    const numeric = columns.map((_, i) => printed.length > 0 && printed.every((r) => typeof r[i] === "number" || r[i] === null));
    const pad = (text, i) => (numeric[i] ? text.padStart(widths[i]) : text.padEnd(widths[i]));
    const line = (r) => r.map(pad).join(" | ").trimEnd();
    const out = [line(columns), widths.map((w) => "-".repeat(w)).join("-+-")];
    for (const r of cells) out.push(line(r));
    if (rows.length > printed.length) out.push(`… ${rows.length - printed.length} more rows`);
    out.push(`(${rows.length} ${rows.length === 1 ? "row" : "rows"})`);
    return out.join("\n") + "\n";
  }

  // ── Checking an answer ───────────────────────────────────

  /**
   * A task's <Tests> block is SQL, not asserts.
   *   Query task:  the correct query. The learner's last result is compared with its result.
   *   State task:  correct statements, then a line `-- check`, then a SELECT. After both the learner's
   *                code and the correct statements ran on fresh data, the SELECT results are compared.
   * A first line `-- ordered` means the row order has to match too.
   */
  function parseTests(text) {
    let ordered = false;
    const kept = [];
    for (const line of text.split("\n")) {
      if (/^\s*--\s*ordered\s*$/i.test(line)) ordered = true;
      else kept.push(line);
    }
    const body = kept.join("\n");
    const split = body.split(/^\s*--\s*check\s*$/im);
    return split.length > 1
      ? { ordered, setup: split[0], query: split.slice(1).join("\n") }
      : { ordered, setup: null, query: body };
  }

  const cellKey = (v) => (v === null ? "null" : typeof v === "number" ? `n${Math.round(v * 1e6) / 1e6}` : `s${show(v)}`);
  const rowKey = (r) => JSON.stringify(r.map(cellKey));
  const listRow = (r) => "(" + r.map(show).join(", ") + ")";

  /** Returns an error message, or null when `got` matches `want`. */
  function compare(got, want, ordered) {
    if (got.columns.length !== want.columns.length) {
      return `Your result has ${got.columns.length} ${got.columns.length === 1 ? "column" : "columns"}, but ${want.columns.length} ${want.columns.length === 1 ? "was" : "were"} expected.`;
    }
    const wantNames = want.columns.map((c) => c.toLowerCase());
    if (got.columns.some((c, i) => c.toLowerCase() !== wantNames[i])) {
      return `The columns should be called: ${want.columns.join(", ")}. Yours: ${got.columns.join(", ")}.`;
    }
    if (got.rows.length !== want.rows.length) {
      return `Your query returned ${got.rows.length} ${got.rows.length === 1 ? "row" : "rows"}, but ${want.rows.length} ${want.rows.length === 1 ? "was" : "were"} expected.`;
    }
    if (ordered) {
      const i = got.rows.findIndex((r, k) => rowKey(r) !== rowKey(want.rows[k]));
      return i < 0 ? null : `Row ${i + 1} of your result is not what was expected: ${listRow(got.rows[i])}. Check the order.`;
    }
    const left = new Map();
    for (const r of want.rows) left.set(rowKey(r), (left.get(rowKey(r)) ?? 0) + 1);
    for (const r of got.rows) {
      const k = rowKey(r);
      if (!left.get(k)) return `This row should not be in your result: ${listRow(r)}.`;
      left.set(k, left.get(k) - 1);
    }
    return null;
  }

  const lastSet = (sets) => sets[sets.length - 1] ?? null;
  const describe = (err) => String((err && err.message) || err);

  function run(code, tests, emit) {
    let db;
    try {
      db = fresh();
      const sets = execute(db, code);
      sets.forEach((set, i) => emit("stdout", (i ? "\n" : "") + table(set)));
      if (sets.length === 0) emit("stdout", "OK. The statement ran and returned no rows.\n");
      if (!tests || !tests.trim()) return { ok: true };

      const spec = parseTests(tests);
      let got;
      let want;
      try {
        if (spec.setup === null) {
          got = lastSet(sets);
          want = lastSet(execute(fresh(), spec.query));
        } else {
          const reference = fresh();
          execute(reference, spec.setup);
          got = lastSet(execute(db, spec.query));
          want = lastSet(execute(reference, spec.query));
        }
      } catch (err) {
        // The learner's code may have removed a table that the check reads.
        return { ok: false, stage: "tests", error: spec.setup === null ? describe(err) : `The check could not run: ${describe(err)}` };
      }
      if (!got) return { ok: false, stage: "tests", error: "Your code did not return any rows to check. Write a SELECT query." };
      const problem = compare(got, want, spec.ordered);
      if (!problem) return { ok: true };
      return { ok: false, stage: "tests", error: spec.setup === null ? problem : `After your code ran, the data is not right. ${problem}` };
    } catch (err) {
      return { ok: false, stage: "code", error: describe(err) };
    } finally {
      if (db) db.close();
    }
  }

  return { run, seed: SEED_SQL };
}

if (typeof module !== "undefined" && module.exports) module.exports = { createSqlRunner, SEED_SQL };
else self.createSqlRunner = createSqlRunner;
