/**
 * Saves the output of every <Run> example in the lessons to src/content/learn/outputs.json.
 * The lesson page shows that output while the learner has not changed the code, so nothing
 * has to be downloaded or run. Run this after adding or changing an example:
 *
 *   pnpm learn:outputs
 *
 * Each output is stored under a hash of its exact code. An example that is missing from the
 * file (new, edited, or different on every run) simply runs live in the browser.
 */
import { createHash } from "node:crypto";
import fs from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";
import { loadPyodide, version as pyodideVersion } from "pyodide";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const learnDir = path.join(root, "src/content/learn");
const outFile = path.join(learnDir, "outputs.json");
const read = (file) => fs.readFileSync(file, "utf8").replace(/\r\n/g, "\n");

// The saved Python output must come from the same Pyodide the learner's browser uses.
const workerVersion = read(path.join(root, "public/learn/py-worker.js")).match(/PYODIDE_VERSION = "([^"]+)"/)[1];
if (workerVersion !== pyodideVersion) {
  throw new Error(`py-worker.js uses Pyodide ${workerVersion}, but ${pyodideVersion} is installed.`);
}

/** Output that changes from run to run, or needs TensorFlow.js (only the browser loads it), is always run live. */
const UNREPEATABLE = /\btf\.|Math\.random|\brandom\.(random|randint|randrange|choice|choices|sample|shuffle|uniform)\(|Date\.now|new Date\(\)|performance\.now|time\.time/;

/** Same key as src/modules/learn/saved-outputs.ts */
const keyOf = (lang, code) => createHash("sha1").update(`${lang}\n${code}`).digest("hex");

/** The code of every fence inside every <Run>, as MDX hands it to the page. */
function examples(text) {
  const found = [];
  for (const run of text.matchAll(/<Run title="([^"]*)">([\s\S]*?)<\/Run>/g)) {
    for (const [, indent, tag, body] of run[2].matchAll(/^([ \t]*)```(\w+)\n([\s\S]*?)\n[ \t]*```[ \t]*$/gm)) {
      const lang = { py: "python", python: "python", js: "javascript", javascript: "javascript" }[tag];
      if (!lang) continue;
      const code = body.replace(new RegExp(`^[ \\t]{0,${indent.length}}`, "gm"), "");
      found.push({ title: run[1], lang, code });
    }
  }
  return found;
}

/** Joins neighbouring lines of the same stream. */
function collect() {
  const lines = [];
  return {
    lines,
    add(kind, text) {
      const last = lines.at(-1);
      if (last?.kind === kind) last.text += text;
      else lines.push({ kind, text });
    },
  };
}

// JavaScript goes through the real worker file, so values are printed exactly as in the browser.
const jsWorker = new vm.Script(read(path.join(root, "public/learn/js-worker.js")));
function runJs(code) {
  return new Promise((resolve) => {
    const out = collect();
    const self = {
      postMessage(msg) {
        if (msg.type === "stdout" || msg.type === "stderr") out.add(msg.type, msg.text);
        if (msg.type === "done") resolve(msg.ok ? { lines: out.lines } : { error: msg.error });
      },
    };
    const context = vm.createContext({ self, console: {}, performance });
    jsWorker.runInContext(context);
    self.onmessage({ data: { id: 1, code } });
  });
}

let pyodide;
async function runPython(code) {
  pyodide ??= await loadPyodide({ packageCacheDir: path.dirname(createRequire(import.meta.url).resolve("pyodide")) });
  const out = collect();
  pyodide.setStdout({ batched: (text) => out.add("stdout", text + "\n") });
  pyodide.setStderr({ batched: (text) => out.add("stderr", text + "\n") });
  await pyodide.loadPackagesFromImports(code, { messageCallback: () => {} });
  const globals = pyodide.globals.get("dict")();
  try {
    await pyodide.runPythonAsync(code, { globals });
    return { lines: out.lines };
  } catch (err) {
    return { error: String(err.message ?? err) };
  } finally {
    globals.destroy();
  }
}

const saved = {};
const live = [];
const failed = [];

for (const track of fs.readdirSync(learnDir).sort()) {
  const dir = path.join(learnDir, track, "lessons");
  if (!fs.existsSync(dir)) continue;
  for (const file of fs.readdirSync(dir).filter((f) => f.endsWith(".mdx")).sort()) {
    for (const { title, lang, code } of examples(read(path.join(dir, file)))) {
      const name = `${track}/${file} "${title}" [${lang}]`;
      if (UNREPEATABLE.test(code)) {
        live.push(name);
        continue;
      }
      const run = lang === "python" ? runPython : runJs;
      const first = await run(code);
      const second = await run(code);
      if (first.error) failed.push(`${name}\n    ${first.error.trim().split("\n").at(-1)}`);
      else if (JSON.stringify(first) !== JSON.stringify(second)) live.push(name);
      else saved[keyOf(lang, code)] = first.lines;
    }
  }
}

const sorted = Object.fromEntries(Object.entries(saved).sort(([a], [b]) => a.localeCompare(b)));
fs.writeFileSync(outFile, JSON.stringify(sorted, null, 1) + "\n");

console.log(`Saved ${Object.keys(sorted).length} outputs to ${path.relative(root, outFile)}`);
if (live.length) console.log(`Always run live (output changes each time):\n  ${live.join("\n  ")}`);
if (failed.length) {
  console.error(`These examples failed:\n  ${failed.join("\n  ")}`);
  process.exitCode = 1;
}
