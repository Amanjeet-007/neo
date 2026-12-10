/**
 * Checks every SQL lesson, the way a learner would meet it:
 *  - each <Run> example runs without an error;
 *  - for each <Task>: the starter does NOT pass the tests, and the solution does.
 *
 *   node scripts/learn-check-sql.mjs [lesson-slug …]
 *
 * It uses the same engine code as the browser (public/learn/sql-core.js). Node does not prove the
 * browser works: after changing the worker or the engine version, also run a lesson in a real browser.
 */
import fs from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const lessonsDir = path.join(root, "src/content/learn/sql/lessons");
const initSqlJs = require("sql.js");
const { createSqlRunner } = require(path.join(root, "public/learn/sql-core.js"));

const read = (file) => fs.readFileSync(file, "utf8").replace(/\r\n/g, "\n");
const sqlFence = (text) => text.match(/^```sql\n([\s\S]*?)\n```[ \t]*$/m)?.[1] ?? null;
const tag = (text, name) => {
  const m = text.match(new RegExp(`<${name}>([\\s\\S]*?)</${name}>`));
  return m ? sqlFence(m[1]) : null;
};

const SQL = await initSqlJs();
const runner = createSqlRunner(SQL);
const silent = () => {};

const only = process.argv.slice(2);
const files = fs
  .readdirSync(lessonsDir)
  .filter((f) => f.endsWith(".mdx") && (only.length === 0 || only.includes(f.replace(/\.mdx$/, ""))));

let checked = 0;
const problems = [];

for (const file of files) {
  const text = read(path.join(lessonsDir, file));

  for (const run of text.matchAll(/<Run title="([^"]*)">([\s\S]*?)<\/Run>/g)) {
    const code = sqlFence(run[2]);
    const result = code === null ? { ok: false, error: "no sql fence" } : runner.run(code, "", silent);
    checked++;
    if (!result.ok) problems.push(`${file}: example "${run[1]}" failed: ${result.error}`);
  }

  const ids = new Set();
  for (const task of text.matchAll(/<Task title="([^"]*)"[^>]*>([\s\S]*?)<\/Task>/g)) {
    const [, title, body] = task;
    const [starter, tests, solution] = [tag(body, "Starter"), tag(body, "Tests"), tag(body, "Solution")];
    checked++;
    if (ids.has(title)) problems.push(`${file}: two tasks are called "${title}"`);
    ids.add(title);
    if (tests === null || solution === null) {
      problems.push(`${file}: task "${title}" is missing <Tests> or <Solution>`);
      continue;
    }
    const good = runner.run(solution, tests, silent);
    if (!good.ok) problems.push(`${file}: task "${title}": the solution does not pass: ${good.error}`);
    if (starter !== null && runner.run(starter, tests, silent).ok) {
      problems.push(`${file}: task "${title}": the starter already passes`);
    }
  }
}

console.log(`${files.length} lessons, ${checked} examples and tasks checked.`);
if (problems.length) {
  console.log(problems.map((p) => "  ✗ " + p).join("\n"));
  process.exit(1);
}
console.log("All good.");
