import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  buildStaticRegistry,
  DS_ITEM_ORDER,
  resolveSplitTarget,
  validateStaticRegistry,
  type RegistryItemDocument,
} from "../index.js";

describe("packages/registry Stage 1 static shadcn registry builder & conformance validator", () => {
  it("enforces Split-Target rules and rejects AGENTS.md or hardcoded src/ paths", () => {
    expect(resolveSplitTarget("scripts/check-design-contract.mjs")).toBe(
      "~/scripts/check-design-contract.mjs",
    );
    expect(resolveSplitTarget(".agents/skills/color/SKILL.md")).toBe(
      "~/.agents/skills/color/SKILL.md",
    );
    expect(resolveSplitTarget("styles/surface.css")).toBe("styles/surface.css");
    expect(() => resolveSplitTarget("AGENTS.md")).toThrow(/Non-Destructive Law/);
    expect(() => resolveSplitTarget("src/styles/surface.css")).toThrow(/Split-Target/);
  });

  it("emits all 9 /ds/*.json items + static hygiene files and passes official shadcn registry validate + all 7 conformance gates", async () => {
    const tempDist = mkdtempSync(join(tmpdir(), "satisium-registry-dist-"));
    try {
      const built = await buildStaticRegistry(tempDist);
      expect(built.emittedFiles).toEqual(
        [
          "_headers",
          "_redirects",
          "robots.txt",
          "ds/registry.json",
          ...DS_ITEM_ORDER.map((n) => `ds/${n}.json`),
        ].sort(),
      );

      const report = validateStaticRegistry(tempDist);
      expect(report.errors).toEqual([]);
      expect(report.shadcnCliPassed).toBe(true);
      expect(report.itemsValidated).toBe(8);
      expect(report.valid).toBe(true);

      // Confirm preset-neutral and preset-editorial ship contrasting styles with identical replaceable targets
      const neutral = JSON.parse(
        readFileSync(join(tempDist, "ds", "preset-neutral.json"), "utf8"),
      ) as RegistryItemDocument;
      const editorial = JSON.parse(
        readFileSync(join(tempDist, "ds", "preset-editorial.json"), "utf8"),
      ) as RegistryItemDocument;

      expect(neutral.files.map((f) => f.target)).toEqual(editorial.files.map((f) => f.target));
      const neutralSurface = neutral.files.find(
        (f) => f.path === "styles/surface/surface.generated.css",
      )?.content;
      const editorialSurface = editorial.files.find(
        (f) => f.path === "styles/surface/surface.generated.css",
      )?.content;
      expect(neutralSurface).toContain("--radius: 0.5rem;");
      expect(editorialSurface).toContain("--radius: 0.25rem;");
    } finally {
      rmSync(tempDist, { recursive: true, force: true });
    }
  });
});
