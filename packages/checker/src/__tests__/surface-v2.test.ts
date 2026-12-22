import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { checkSourceFile, loadWorkspaceContracts } from "../index.js";

describe("Surface v2.0 checker rules", () => {
  it("loads surface.contract.json and enforces v2.0 rules with surface-engine-ignore support", () => {
    const dir = mkdtempSync(join(tmpdir(), "satisium-surface-v2-checker-"));
    try {
      mkdirSync(join(dir, "src", "styles", "surface"), { recursive: true });
      writeFileSync(
        join(dir, "src", "styles", "surface", "surface.contract.json"),
        JSON.stringify({
          contractVersion: 1,
          socket: "surface",
          specVersion: "2.0",
          radius: "0.625rem",
          elevation: { mode: "drop", darkMode: "none", zeroDefaultShadows: true },
          borders: { default: "none", severity: "warning", width: "1px" },
          glass: { blurSteps: ["sm", "md"] },
          layers: { base: 0, modal: 50 },
          ignorePaths: [],
        }),
      );

      const contracts = loadWorkspaceContracts(dir);
      expect(contracts.mode).toBe("sidecar");
      expect(contracts.surface?.contract.specVersion).toBe("2.0");

      const source = [
        `export function Card() {`,
        `  return (`,
        `    <div className="rounded-[9px] shadow-md drop-shadow-lg dark:drop-shadow-none z-[99] backdrop-blur-md border">`,
        `      {/* surface-engine-ignore: intentional hairline divider */}`,
        `      <hr className="border-t" />`,
        `    </div>`,
        `  );`,
        `}`,
      ].join("\n");

      const defaultRules = new Set(
        checkSourceFile("src/components/Card.tsx", source, contracts).map((v) => v.rule),
      );
      expect(defaultRules.has("surface/border-policy")).toBe(false);

      const violations = checkSourceFile("src/components/Card.tsx", source, contracts, {
        profile: "taste",
      });
      const rules = new Set(violations.map((v) => v.rule));

      expect(rules.has("surface/arbitrary-bracket")).toBe(true);
      expect(rules.has("surface/dead-box-shadow")).toBe(true);
      expect(rules.has("surface/raw-drop-shadow")).toBe(true);
      expect(rules.has("surface/manual-dark-drop-shadow")).toBe(true);
      expect(rules.has("surface/arbitrary-z-index")).toBe(true);
      expect(rules.has("surface/raw-backdrop-blur")).toBe(true);
      expect(rules.has("surface/border-policy")).toBe(true);

      const borderViolations = violations.filter((v) => v.rule === "surface/border-policy");
      expect(borderViolations).toHaveLength(1);
      expect(borderViolations[0]?.severity).toBe("warning");
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
