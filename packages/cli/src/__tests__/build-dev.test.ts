import { existsSync, mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { isGeneratedArtifactPath, runBuildCommand, startDevWatcher } from "../index.js";

function writeMinimalSurfaceWorkspace(dir: string, withSrcDir: boolean, radius = "0.5rem"): void {
  if (withSrcDir) {
    mkdirSync(join(dir, "src"), { recursive: true });
  }
  mkdirSync(join(dir, "design-system"), { recursive: true });
  writeFileSync(
    join(dir, "design-system", "surface.config.ts"),
    `export default { radius: ${JSON.stringify(radius)} };\n`,
  );
}

describe("packages/cli commands/ds/build & commands/ds/dev", () => {
  it("supports --dry-run, atomic build, --check exit 0 on clean, and --check exit 2 on drift in both src/ and root layouts", async () => {
    for (const withSrc of [true, false]) {
      const dir = mkdtempSync(join(tmpdir(), `satisium-build-${withSrc ? "src" : "root"}-`));
      try {
        writeMinimalSurfaceWorkspace(dir, withSrc, "0.625rem");
        const expectedDiskFile = withSrc
          ? join(dir, "src", "styles", "surface.css")
          : join(dir, "styles", "surface.css");

        // 1. --dry-run does not mutate disk
        const dry = await runBuildCommand({ cwd: dir, dryRun: true });
        expect(dry.exitCode).toBe(0);
        expect(dry.files[0]?.status).toBe("would-write");
        expect(existsSync(expectedDiskFile)).toBe(false);

        // 2. --check before build detects drift and exits 2 without writing
        const preCheck = await runBuildCommand({ cwd: dir, check: true });
        expect(preCheck.exitCode).toBe(2);
        expect(preCheck.ok).toBe(false);
        expect(preCheck.driftedFiles).toEqual([
          withSrc ? "src/styles/surface.css" : "styles/surface.css",
        ]);
        expect(existsSync(expectedDiskFile)).toBe(false);

        // 3. Real build writes atomically
        const built = await runBuildCommand({ cwd: dir });
        expect(built.exitCode).toBe(0);
        expect(built.files[0]?.status).toBe("written");
        expect(readFileSync(expectedDiskFile, "utf8")).toContain("--radius: 0.625rem;");

        // 4. --check after build exits 0
        const postCheck = await runBuildCommand({ cwd: dir, check: true });
        expect(postCheck.exitCode).toBe(0);
        expect(postCheck.driftedFiles).toEqual([]);

        // 5. Mutating output on disk triggers --check exit 2
        writeFileSync(expectedDiskFile, "/* drifted */\n");
        const driftCheck = await runBuildCommand({ cwd: dir, check: true });
        expect(driftCheck.exitCode).toBe(2);
        expect(driftCheck.driftedFiles).toHaveLength(1);
      } finally {
        rmSync(dir, { recursive: true, force: true });
      }
    }
  });

  it("ignores generated artifacts in dev watcher and rebuilds cleanly on config edits", async () => {
    expect(isGeneratedArtifactPath("styles/color/color.generated.css")).toBe(true);
    expect(isGeneratedArtifactPath("styles/color/color.contract.json")).toBe(true);
    expect(isGeneratedArtifactPath("styles/type/type.preload.json")).toBe(true);
    expect(isGeneratedArtifactPath("styles/surface.css")).toBe(true);
    expect(isGeneratedArtifactPath("design-system/surface.config.ts")).toBe(false);

    const dir = mkdtempSync(join(tmpdir(), "satisium-dev-watch-"));
    try {
      writeMinimalSurfaceWorkspace(dir, false, "0.5rem");
      let rebuildCount = 0;

      const handle = await startDevWatcher({
        cwd: dir,
        debounceMs: 40,
        onBuild() {
          rebuildCount += 1;
        },
      });

      try {
        expect(rebuildCount).toBe(1);
        expect(readFileSync(join(dir, "styles", "surface.css"), "utf8")).toContain(
          "--radius: 0.5rem;",
        );

        // Trigger a config edit and wait for debounced rebuild
        writeFileSync(
          join(dir, "design-system", "surface.config.ts"),
          `export default { radius: "1rem" };\n`,
        );

        await new Promise<void>((resolveWait, rejectWait) => {
          const deadline = Date.now() + 2000;
          const poll = (): void => {
            if (rebuildCount >= 2) {
              resolveWait();
              return;
            }
            if (Date.now() > deadline) {
              rejectWait(new Error("Timed out waiting for dev watcher rebuild"));
              return;
            }
            setTimeout(poll, 25);
          };
          poll();
        });

        expect(readFileSync(join(dir, "styles", "surface.css"), "utf8")).toContain(
          "--radius: 1rem;",
        );
      } finally {
        handle.close();
      }
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
