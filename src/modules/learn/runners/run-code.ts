import type { VariantId } from "../learn.types";

/**
 * Runs learner code in the browser. Nothing is executed on our server.
 * - Python: one shared Pyodide worker (public/learn/py-worker.js), kept warm between runs.
 * - JavaScript: a fresh worker per run (public/learn/js-worker.js).
 * - SQL: a fresh worker per run (public/learn/sql-worker.js), with sql.js (SQLite) loaded from the CDN.
 * The time limit only counts while code is running. Downloading Python or a package has its own,
 * much longer limit, so a slow connection is not reported as an endless loop.
 */

export type RunResult =
  | { ok: true }
  | { ok: false; stage: "code" | "tests" | "timeout"; error: string };

export type RunHandlers = {
  onOutput: (stream: "stdout" | "stderr", text: string) => void;
  onStatus: (text: string) => void;
};

type WorkerMessage =
  | { id: number; type: "status" | "stdout" | "stderr"; text: string }
  | { id: number; type: "done"; ok: boolean; stage?: "code" | "tests"; error?: string; restart?: boolean };

const LIMIT_MS: Record<VariantId, number> = { python: 15_000, javascript: 8_000, sql: 8_000 };
const DOWNLOAD_LIMIT_MS = 180_000;

let nextId = 1;
let pyWorker: Worker | null = null;
let pyQueue: Promise<unknown> = Promise.resolve();

function getPyWorker() {
  if (!pyWorker) pyWorker = new Worker("/learn/py-worker.js", { type: "module" });
  return pyWorker;
}

// Same files as public/learn/sql-worker.js loads. Fetching them early puts them in the browser cache.
const SQLJS_FILES = [
  "https://cdn.jsdelivr.net/npm/sql.js@1.17.0/dist/sql-wasm.js",
  "https://cdn.jsdelivr.net/npm/sql.js@1.17.0/dist/sql-wasm.wasm",
];
let sqlWarmed = false;

/** Start downloading the language engine early (when the learner starts editing code). */
export function warmUp(lang: VariantId) {
  if (lang === "python") getPyWorker().postMessage({ type: "warm" });
  if (lang === "sql" && !sqlWarmed) {
    sqlWarmed = true;
    for (const url of SQLJS_FILES) fetch(url).catch(() => {});
  }
}

function runInWorker(
  worker: Worker,
  payload: { code: string; tests?: string },
  handlers: RunHandlers,
  limitMs: number,
  discardWorker: () => void,
  /** True when the worker has to download something before it can start the code. */
  downloadsFirst: boolean,
): Promise<RunResult> {
  return new Promise((resolve) => {
    const id = nextId++;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const finish = (result: RunResult) => {
      clearTimeout(timer);
      worker.removeEventListener("message", onMessage);
      worker.removeEventListener("error", onError);
      handlers.onStatus("");
      resolve(result);
    };

    const stopAfter = (ms: number, error: string) => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        discardWorker();
        finish({ ok: false, stage: "timeout", error });
      }, ms);
    };
    const limitRun = () =>
      stopAfter(limitMs, `Stopped after ${limitMs / 1000} seconds. Is there a loop that never ends?`);
    const limitDownload = () =>
      stopAfter(
        DOWNLOAD_LIMIT_MS,
        "The download is taking too long. Check your internet connection and press Run again.",
      );

    const onMessage = (e: MessageEvent<WorkerMessage>) => {
      const msg = e.data;
      if (msg.id !== id) return;
      if (msg.type !== "done") {
        if (msg.type === "status") {
          handlers.onStatus(msg.text);
          // A status text means "downloading"; an empty one means "the code starts now".
          if (msg.text) limitDownload();
          else limitRun();
        } else {
          handlers.onOutput(msg.type, msg.text);
        }
      } else if (msg.ok) {
        finish({ ok: true });
      } else {
        if (msg.restart) discardWorker();
        finish({ ok: false, stage: msg.stage ?? "code", error: msg.error ?? "Something went wrong." });
      }
    };

    const onError = (e: ErrorEvent) => {
      discardWorker(); // the worker is broken
      finish({ ok: false, stage: "code", error: e.message || "The code runner failed to start." });
    };

    worker.addEventListener("message", onMessage);
    worker.addEventListener("error", onError);
    if (downloadsFirst) limitDownload();
    else limitRun();
    worker.postMessage({ id, ...payload });
  });
}

export function runCode(
  lang: VariantId,
  payload: { code: string; tests?: string },
  handlers: RunHandlers,
): Promise<RunResult> {
  if (lang === "javascript") {
    const worker = new Worker("/learn/js-worker.js");
    return runInWorker(worker, payload, handlers, LIMIT_MS.javascript, () => {}, false).finally(() =>
      worker.terminate(),
    );
  }

  if (lang === "sql") {
    // Downloads the SQL engine first (once; the browser keeps it), so the longer download limit applies at the start.
    const worker = new Worker("/learn/sql-worker.js");
    return runInWorker(worker, payload, handlers, LIMIT_MS.sql, () => {}, true).finally(() => worker.terminate());
  }

  // Python runs one at a time on the shared worker.
  const run = pyQueue.then(() =>
    runInWorker(
      getPyWorker(),
      payload,
      handlers,
      LIMIT_MS.python,
      () => {
        pyWorker?.terminate();
        pyWorker = null; // next run starts a fresh worker (Pyodide comes from the browser cache)
      },
      true,
    ),
  );
  pyQueue = run.catch(() => undefined);
  return run;
}
