import "server-only";
import { createHash } from "node:crypto";
import outputs from "@/content/learn/outputs.json";
import type { OutputLine } from "./components/use-runner";
import type { VariantId } from "./learn.types";

/**
 * The output of a lesson example, recorded by `pnpm learn:outputs`, or undefined
 * when there is none for exactly this code (then it has to run in the browser).
 */
export function savedOutput(lang: VariantId, code: string): OutputLine[] | undefined {
  // Same key as scripts/learn-outputs.mjs
  const key = createHash("sha1").update(`${lang}\n${code}`).digest("hex");
  return (outputs as Record<string, OutputLine[]>)[key];
}
