import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { brotliCompressSync } from "node:zlib";
import { compileSurface } from "@satisium/design-core";
import { describe, expect, it } from "vitest";
import {
  atomicWriteFile,
  CliError,
  discoverSocketConfigs,
  loadSocketConfigChain,
  nodeWoff2Decompressor,
  redactSecrets,
  type FetchLike,
} from "../index.js";

describe("packages/cli Host Loader (jiti), atomic writes & secret redaction", () => {
  it("loads .config.ts with extensionless relative imports identically in both CJS and ESM repos including surface.config.ts", async () => {
    for (const repoType of ["cjs", "esm"] as const) {
      const dir = mkdtempSync(join(tmpdir(), `satisium-cli-${repoType}-`));
      try {
        writeFileSync(
          join(dir, "package.json"),
          JSON.stringify(
            repoType === "esm" ? { name: "esm-app", type: "module" } : { name: "cjs-app" },
          ),
        );
        mkdirSync(join(dir, "design-system"), { recursive: true });
        writeFileSync(
          join(dir, "design-system", "shared-radius.ts"),
          `export const APP_RADIUS = "0.75rem";\n`,
        );
        writeFileSync(
          join(dir, "design-system", "surface.config.ts"),
          `import { APP_RADIUS } from "./shared-radius";\nexport default { radius: APP_RADIUS };\n`,
        );

        const discovered = discoverSocketConfigs(dir);
        expect(discovered.map((d) => d.socket)).toEqual(["surface"]);

        const loaded = await loadSocketConfigChain("surface", discovered[0]!.entryPath, {
          cwd: dir,
        });
        expect(loaded.chain).toEqual([{ radius: "0.75rem" }]);
        const compiled = compileSurface(loaded.chain);
        expect(compiled.files["styles/surface.css"]).toContain("--radius: 0.75rem;");
      } finally {
        rmSync(dir, { recursive: true, force: true });
      }
    }
  });

  it("resolves sibling ../ extends chains deterministically and rejects cycles and missing files with exitCode 2", async () => {
    const parentDir = mkdtempSync(join(tmpdir(), "satisium-cli-sibling-"));
    try {
      const brandDir = join(parentDir, "shared-brand");
      const appDir = join(parentDir, "consumer-app");
      mkdirSync(brandDir, { recursive: true });
      mkdirSync(join(appDir, "design-system"), { recursive: true });

      writeFileSync(
        join(brandDir, "color.base.ts"),
        `export default { standard: "shadcn", modes: { light: { scheme: "light", default: true } } };\n`,
      );
      writeFileSync(
        join(appDir, "design-system", "color.config.ts"),
        `export default { extends: "../../shared-brand/color.base.ts", preset: "custom" };\n`,
      );

      const loaded = await loadSocketConfigChain(
        "color",
        join(appDir, "design-system", "color.config.ts"),
        { cwd: appDir },
      );
      expect(loaded.chain).toHaveLength(2);
      expect(loaded.chain[0]).toEqual({
        standard: "shadcn",
        modes: { light: { scheme: "light", default: true } },
      });
      expect(loaded.chain[1]).toEqual({ preset: "custom" });
      expect(loaded.watchedFiles).toContain(join(brandDir, "color.base.ts"));

      // Cycle detection -> exitCode 2
      writeFileSync(
        join(appDir, "design-system", "a.ts"),
        `export default { extends: "./b.ts" };\n`,
      );
      writeFileSync(
        join(appDir, "design-system", "b.ts"),
        `export default { extends: "./a.ts" };\n`,
      );
      await expect(
        loadSocketConfigChain("color", join(appDir, "design-system", "a.ts"), { cwd: appDir }),
      ).rejects.toMatchObject({ name: "CliError", exitCode: 2, code: "EXTENDS_CYCLE" });

      // Missing extends -> exitCode 2
      writeFileSync(
        join(appDir, "design-system", "missing.ts"),
        `export default { extends: "./does-not-exist.ts" };\n`,
      );
      await expect(
        loadSocketConfigChain("color", join(appDir, "design-system", "missing.ts"), {
          cwd: appDir,
        }),
      ).rejects.toMatchObject({ name: "CliError", exitCode: 2, code: "MISSING_EXTENDS" });
    } finally {
      rmSync(parentDir, { recursive: true, force: true });
    }
  });

  it("allows https:// static JSON remote extends and rejects remote .ts/.js, http://, and --offline with exitCode 2", async () => {
    const dir = mkdtempSync(join(tmpdir(), "satisium-cli-remote-"));
    try {
      mkdirSync(join(dir, "design-system"), { recursive: true });
      const cfgPath = join(dir, "design-system", "surface.config.ts");

      // Valid https:// static JSON
      writeFileSync(
        cfgPath,
        `export default { extends: "https://example.com/presets/surface.json" };\n`,
      );
      const mockFetch: FetchLike = async () => ({
        ok: true,
        status: 200,
        headers: { get: () => "application/json; charset=utf-8" },
        text: async () => JSON.stringify({ radius: "0.625rem" }),
      });

      const okRes = await loadSocketConfigChain("surface", cfgPath, {
        cwd: dir,
        fetchImpl: mockFetch,
      });
      expect(okRes.chain[0]).toEqual({ radius: "0.625rem" });

      // --offline blocks remote https:// JSON with exitCode 2
      await expect(
        loadSocketConfigChain("surface", cfgPath, {
          cwd: dir,
          offline: true,
          fetchImpl: mockFetch,
        }),
      ).rejects.toMatchObject({ exitCode: 2, code: "OFFLINE_REMOTE_EXTENDS" });

      // Remote .ts code execution rejected with exitCode 2
      writeFileSync(
        cfgPath,
        `export default { extends: "https://example.com/evil/color.config.ts" };\n`,
      );
      await expect(
        loadSocketConfigChain("surface", cfgPath, { cwd: dir, fetchImpl: mockFetch }),
      ).rejects.toMatchObject({ exitCode: 2, code: "REMOTE_CODE_EXECUTION_FORBIDDEN" });

      // Insecure http:// rejected with exitCode 2
      writeFileSync(
        cfgPath,
        `export default { extends: "http://example.com/presets/surface.json" };\n`,
      );
      await expect(
        loadSocketConfigChain("surface", cfgPath, { cwd: dir, fetchImpl: mockFetch }),
      ).rejects.toMatchObject({ exitCode: 2, code: "UNSAFE_REMOTE_EXTENDS" });
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("loads local .woff2 font buffers from public/ and exposes a working Brotli decompressor", async () => {
    const dir = mkdtempSync(join(tmpdir(), "satisium-cli-fonts-"));
    try {
      mkdirSync(join(dir, "public", "fonts"), { recursive: true });
      mkdirSync(join(dir, "design-system"), { recursive: true });

      const samplePayload = new TextEncoder().encode("sfnt-test-payload");
      const compressed = brotliCompressSync(samplePayload);
      const fontDiskPath = join(dir, "public", "fonts", "inter.woff2");
      writeFileSync(fontDiskPath, compressed);

      writeFileSync(
        join(dir, "design-system", "type.config.ts"),
        `export default { fonts: { sans: { family: "Inter", files: [{ src: "/fonts/inter.woff2" }], fallback: "sans-serif" } } };\n`,
      );

      const loaded = await loadSocketConfigChain(
        "type",
        join(dir, "design-system", "type.config.ts"),
        { cwd: dir },
      );
      const loadedBuf = loaded.fontBuffers?.get("/fonts/inter.woff2");
      expect(loadedBuf).toBeInstanceOf(Uint8Array);
      expect(loaded.watchedFiles).toContain(fontDiskPath);

      const roundTripped = nodeWoff2Decompressor(loadedBuf!);
      expect(new TextDecoder().decode(roundTripped)).toBe("sfnt-test-payload");
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("writes files atomically and redacts sensitive tokens from logs", async () => {
    const dir = mkdtempSync(join(tmpdir(), "satisium-cli-atomic-"));
    try {
      const outPath = join(dir, "nested", "styles", "surface.css");
      await atomicWriteFile(outPath, "@layer surface {}\n");
      expect(readFileSync(outPath, "utf8")).toBe("@layer surface {}\n");

      const redacted = redactSecrets(
        "Authorization: Bearer abc123.xyz SATISIUM_LICENSE_KEY=sat_live_secret9999 https://user:pass@example.com/a",
      );
      expect(redacted).not.toContain("abc123.xyz");
      expect(redacted).not.toContain("sat_live_secret9999");
      expect(redacted).not.toContain("pass");
      expect(new CliError(2, "TEST", "msg").exitCode).toBe(2);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
