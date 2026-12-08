import { fileURLToPath } from "node:url";
import * as esbuild from "esbuild";
import { describe, expect, it } from "vitest";

describe("packages/core browser-purity gate", () => {
  it("bundles packages/core/src/index.ts cleanly for browser with zero node:* specifiers", async () => {
    const entryPoint = fileURLToPath(new URL("../index.ts", import.meta.url));

    const result = await esbuild.build({
      entryPoints: [entryPoint],
      platform: "browser",
      bundle: true,
      format: "esm",
      write: false,
    });

    expect(result.errors).toEqual([]);
    expect(result.warnings).toEqual([]);

    const output = result.outputFiles[0];
    expect(output).toBeDefined();
    expect(output!.text.length).toBeGreaterThan(0);
    expect(output!.text).not.toMatch(/\bnode:/);
  });
});
