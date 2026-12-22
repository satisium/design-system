import { cpSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { validateSystemPresetPack } from "@satisium/design-core";
import { runBuildCommand } from "satisium";
import { describe, expect, it } from "vitest";
import { compilePresetFiles, getPresetDir, loadPresetConfigs, PRESET_NAMES } from "../index.js";

const EXPECTED_PRESET_FILES = [
  "styles/color/color.contract.json",
  "styles/color/color.generated.css",
  "styles/color/color.tailwind.css",
  "styles/motion/motion.contract.json",
  "styles/motion/motion.generated.css",
  "styles/motion/motion.generated.ts",
  "styles/motion/motion.tailwind.css",
  "styles/surface/surface.contract.json",
  "styles/surface/surface.generated.css",
  "styles/surface/surface.tailwind.css",
  "styles/type/type.contract.json",
  "styles/type/type.generated.css",
  "styles/type/type.preload.json",
  "styles/type/type.tailwind.css",
];

describe("packages/presets MIT reference packs (neutral & editorial)", () => {
  it("both presets pass strict marketplace validateSystemPresetPack with zero errors", async () => {
    for (const name of PRESET_NAMES) {
      const configs = await loadPresetConfigs(name);
      const validation = validateSystemPresetPack(configs, { marketplace: true });
      expect(validation.errors).toEqual([]);
      expect(validation.valid).toBe(true);
      expect(validation.badges).toContain("shadcn-ready");
      expect(validation.badges).toContain("WCAG AA");
      expect(validation.badges).toContain("WCAG 1.4.4 Fluid");
      expect(validation.badges).toContain("Reduced-Motion Safe");
    }
  });

  it("compile via packages/cli runBuildCommand to identical replaceable styles/* file sets with contrasting identities", async () => {
    const neutralFiles = await compilePresetFiles("neutral");
    const editorialFiles = await compilePresetFiles("editorial");

    expect(Object.keys(neutralFiles)).toEqual(EXPECTED_PRESET_FILES);
    expect(Object.keys(editorialFiles)).toEqual(EXPECTED_PRESET_FILES);

    // Contrasting visual identities (radius, modes, serif display font, springs)
    expect(neutralFiles["styles/surface/surface.generated.css"]).toContain("--radius: 0.5rem;");
    expect(editorialFiles["styles/surface/surface.generated.css"]).toContain("--radius: 0.25rem;");
    expect(neutralFiles["styles/color/color.generated.css"]).toContain("sepia");
    expect(editorialFiles["styles/type/type.generated.css"]).toContain("--font-newsreader");

    // Dogfood real packages/cli build + --check against a temp copy of each preset
    for (const name of PRESET_NAMES) {
      const tempDir = mkdtempSync(join(tmpdir(), `satisium-preset-${name}-`));
      try {
        cpSync(getPresetDir(name), tempDir, { recursive: true });
        const buildRes = await runBuildCommand({ cwd: tempDir });
        expect(buildRes.exitCode).toBe(0);
        expect(buildRes.sockets).toEqual(["surface", "color", "type", "motion"]);
        expect(buildRes.files.map((f) => f.path)).toEqual(EXPECTED_PRESET_FILES);

        const checkRes = await runBuildCommand({ cwd: tempDir, check: true });
        expect(checkRes.exitCode).toBe(0);
      } finally {
        rmSync(tempDir, { recursive: true, force: true });
      }
    }
  });
});
