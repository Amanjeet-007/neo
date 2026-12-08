/* Python runner for Neo Learn. Runs in a Web Worker, in the learner's browser.
 * Pyodide (Python compiled to WebAssembly) is loaded from the jsDelivr CDN,
 * so it costs nothing on our hosting. Packages such as numpy, pandas and
 * scikit-learn are fetched on first import.
 *
 * This must be a module worker: Pyodide refuses to start in a classic one.
 *
 * Message in:  { id, code, tests? }
 * Messages out: { id, type: "status" | "stdout" | "stderr", text }
 *               { id, type: "done", ok, stage?, error? }   stage: "code" | "tests"
 */
const PYODIDE_VERSION = "314.0.8";
const INDEX_URL = `https://cdn.jsdelivr.net/pyodide/v${PYODIDE_VERSION}/full/`;

let ready = null;
let loaded = false;
let currentId = null;

function send(msg) {
  self.postMessage({ id: currentId, ...msg });
}

async function load() {
  const { loadPyodide } = await import(`${INDEX_URL}pyodide.mjs`);
  const py = await loadPyodide({ indexURL: INDEX_URL });
  py.setStdout({ batched: (text) => send({ type: "stdout", text: text + "\n" }) });
  py.setStderr({ batched: (text) => send({ type: "stderr", text: text + "\n" }) });
  loaded = true;
  return py;
}

function boot() {
  ready ??= load();
  return ready;
}

/** Keep only the part of a traceback that points at the learner's code. */
function cleanError(err) {
  const text = String((err && err.message) || err);
  const lines = text.split("\n");
  const start = lines.findIndex((l) => l.includes('File "<exec>"'));
  const kept = start >= 0 ? lines.slice(start) : lines;
  return ["Traceback (most recent call last):", ...kept]
    .join("\n")
    .replace(/File "<exec>"/g, 'File "your code"')
    .trim();
}

/**
 * The first import of a big library can take many seconds. Doing it here, while the page still
 * says "Loading packages…", keeps that time out of the limit for the learner's own code.
 */
async function importHeavy(py, source) {
  const modules = source.matchAll(/^[ \t]*(?:from|import)[ \t]+((?:sklearn|scipy|pandas|numpy)(?:\.\w+)*)/gm);
  for (const [, name] of modules) {
    try {
      await py.runPythonAsync(`import ${name}`);
    } catch {
      // The learner's own import will report the problem.
    }
  }
}

async function run({ id, code, tests }) {
  currentId = id;
  // Also sent when a warm-up has started the download but not finished it.
  if (!loaded) send({ type: "status", text: "Loading Python (the first run can take a while)…" });
  let py;
  try {
    py = await boot();
  } catch (err) {
    console.warn("Pyodide failed to load:", err);
    send({
      type: "done",
      ok: false,
      // A failed import stays failed inside this worker, so the page must start a new one.
      restart: true,
      stage: "code",
      error: "Python could not be downloaded. Check your internet connection and press Run again.",
    });
    return;
  }

  try {
    send({ type: "status", text: "Loading packages…" });
    await py.loadPackagesFromImports(code + "\n" + (tests || ""), {
      messageCallback: () => {},
      errorCallback: () => {},
    });
  } catch {
    // An unknown import will fail below with a clear ModuleNotFoundError.
  }
  await importHeavy(py, code + "\n" + (tests || ""));
  send({ type: "status", text: "" });

  // A fresh namespace per run, so runs do not leak variables into each other.
  const globals = py.globals.get("dict")();
  try {
    try {
      await py.runPythonAsync(code, { globals });
    } catch (err) {
      send({ type: "done", ok: false, stage: "code", error: cleanError(err) });
      return;
    }
    if (tests) {
      try {
        await py.runPythonAsync(tests, { globals });
      } catch (err) {
        const text = String((err && err.message) || err);
        const assertion = text.match(/AssertionError:?\s*(.*)\s*$/);
        send({
          type: "done",
          ok: false,
          stage: "tests",
          error: assertion ? assertion[1].trim() || "A check did not pass." : cleanError(err),
        });
        return;
      }
    }
    send({ type: "done", ok: true });
  } finally {
    globals.destroy();
  }
}

self.onmessage = (e) => {
  if (e.data && e.data.type === "warm") {
    boot().catch(() => {}); // a real run reports the problem
    return;
  }
  run(e.data).catch((err) => send({ type: "done", ok: false, stage: "code", error: String(err) }));
};
