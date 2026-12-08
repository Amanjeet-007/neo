/* JavaScript runner for Neo Learn. A new worker is created for every run,
 * so code cannot touch the page, and an endless loop is stopped by terminating it.
 * TensorFlow.js is loaded from the jsDelivr CDN only when the code uses `tf.`.
 *
 * Message in:  { id, code, tests? }
 * Messages out: { id, type: "status" | "stdout" | "stderr", text }
 *               { id, type: "done", ok, stage?, error? }   stage: "code" | "tests"
 */
const TFJS_URL = "https://cdn.jsdelivr.net/npm/@tensorflow/tfjs@4.22.0/dist/tf.min.js";

let currentId = null;
function send(msg) {
  self.postMessage({ id: currentId, ...msg });
}

/** Format values like the browser console does, e.g. [ 1, 2, 3 ] and { a: 1 }. */
function inspect(value, depth = 0, nested = false) {
  if (typeof value === "string") return nested ? `'${value}'` : value;
  if (value === null || value === undefined || typeof value !== "object") {
    if (typeof value === "function") return `[Function ${value.name || "anonymous"}]`;
    return String(value);
  }
  if (depth > 3) return Array.isArray(value) ? "[Array]" : "[Object]";
  if (Array.isArray(value) || ArrayBuffer.isView(value)) {
    const items = Array.from(value, (v) => inspect(v, depth + 1, true));
    return items.length ? `[ ${items.join(", ")} ]` : "[]";
  }
  if (value instanceof Map) {
    const items = [...value].map(([k, v]) => `${inspect(k, depth + 1, true)} => ${inspect(v, depth + 1, true)}`);
    return `Map(${value.size}) { ${items.join(", ")} }`;
  }
  if (value instanceof Set) {
    return `Set(${value.size}) { ${[...value].map((v) => inspect(v, depth + 1, true)).join(", ")} }`;
  }
  if (value instanceof Error) return `${value.name}: ${value.message}`;
  // TensorFlow.js tensors print nicely through their own toString
  if (typeof value.dataSync === "function" && typeof value.toString === "function") return value.toString();
  const entries = Object.entries(value).map(([k, v]) => `${k}: ${inspect(v, depth + 1, true)}`);
  return entries.length ? `{ ${entries.join(", ")} }` : "{}";
}

const format = (args) => args.map((a) => inspect(a)).join(" ") + "\n";

console.log = (...args) => send({ type: "stdout", text: format(args) });
console.info = console.log;
console.warn = (...args) => send({ type: "stderr", text: format(args) });
console.error = console.warn;

function assert(condition, message) {
  if (!condition) {
    const err = new Error(message || "A check did not pass.");
    err.name = "AssertionError";
    throw err;
  }
}

function describe(err) {
  if (err && err.name && err.message) return `${err.name}: ${err.message}`;
  return String(err);
}

const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor;

self.onmessage = async (e) => {
  const { id, code, tests } = e.data;
  currentId = id;

  if (/\btf\./.test(code + (tests || ""))) {
    send({ type: "status", text: "Loading TensorFlow.js…" });
    try {
      importScripts(TFJS_URL);
      // Lesson models are tiny: the CPU is fast enough, gives the same numbers on every device,
      // and avoids WebGL warnings in the learner's output where a worker has no graphics access.
      await self.tf.setBackend("cpu");
    } catch (err) {
      send({ type: "done", ok: false, stage: "code", error: "Could not load TensorFlow.js: " + describe(err) });
      return;
    }
    send({ type: "status", text: "" });
  }

  // The learner's code and the tests share one scope, so tests can call the learner's functions.
  const phase = { current: "code" };
  let fn;
  try {
    fn = new AsyncFunction("assert", "__phase", `${code}\n;__phase.current = "tests";\n${tests || ""}`);
  } catch (err) {
    send({ type: "done", ok: false, stage: "code", error: describe(err) });
    return;
  }

  try {
    await fn(assert, phase);
    send({ type: "done", ok: true });
  } catch (err) {
    const inTests = phase.current === "tests";
    send({
      type: "done",
      ok: false,
      stage: inTests ? "tests" : "code",
      error: inTests && err && err.name === "AssertionError" ? err.message : describe(err),
    });
  }
};
