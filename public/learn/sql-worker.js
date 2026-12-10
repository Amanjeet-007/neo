/* SQL runner for Neo Learn. A new worker is created for every run, so a query that never
 * ends (for example a recursive one) is stopped by terminating the worker.
 * sql.js (SQLite compiled to WebAssembly, about 1 MB) is loaded from the jsDelivr CDN, so it
 * costs nothing on our hosting, and the browser keeps it in its cache after the first lesson.
 *
 * Message in:  { id, code, tests? }
 * Messages out: { id, type: "status" | "stdout" | "stderr", text }
 *               { id, type: "done", ok, stage?, error? }   stage: "code" | "tests"
 */
const SQLJS_BASE = "https://cdn.jsdelivr.net/npm/sql.js@1.17.0/dist/";

importScripts("/learn/sql-core.js");

let currentId = null;
function send(msg) {
  self.postMessage({ id: currentId, ...msg });
}

self.onmessage = async (e) => {
  const { id, code, tests } = e.data;
  currentId = id;

  let runner;
  try {
    send({ type: "status", text: "Loading SQL…" });
    importScripts(`${SQLJS_BASE}sql-wasm.js`);
    const SQL = await self.initSqlJs({ locateFile: (file) => `${SQLJS_BASE}${file}` });
    runner = self.createSqlRunner(SQL);
    send({ type: "status", text: "" });
  } catch (err) {
    send({ type: "done", ok: false, stage: "code", error: "Could not load SQL: " + String((err && err.message) || err) });
    return;
  }

  const result = runner.run(code, tests, (kind, text) => send({ type: kind, text }));
  send({ type: "done", ...result });
};
