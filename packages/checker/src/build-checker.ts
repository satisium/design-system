import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import * as esbuild from "esbuild";

/**
 * Bundles the single identical universal zero-dependency `~/scripts/check-design-contract.mjs`
 * script using esbuild (Node 22 ESM, zero external npm imports).
 */
export async function buildStandaloneChecker(): Promise<string> {
  const candidates = [
    fileURLToPath(new URL("./cli-entry.ts", import.meta.url)),
    fileURLToPath(new URL("./cli-entry.js", import.meta.url)),
    fileURLToPath(new URL("../src/cli-entry.ts", import.meta.url)),
  ];
  const entryPoint = candidates.find((p) => existsSync(p));
  if (!entryPoint) {
    throw new Error(
      `Could not locate checker CLI entry point (checked: ${candidates.join(", ")}).`,
    );
  }

  const result = await esbuild.build({
    entryPoints: [entryPoint],
    platform: "node",
    target: "node22",
    format: "esm",
    bundle: true,
    minify: false,
    write: false,
    banner: {
      js: "#!/usr/bin/env node\n/* Universal Design Contract Checker — Zero-Dependency Standalone Script (Do Not Edit) */",
    },
  });

  if (result.errors.length > 0) {
    const msgs = result.errors.map((e) => e.text).join("; ");
    throw new Error(`Failed to bundle standalone checker: ${msgs}`);
  }

  const output = result.outputFiles[0];
  if (!output) {
    throw new Error("esbuild produced no output file for standalone checker.");
  }

  return output.text;
}
