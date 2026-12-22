import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  buildStandaloneChecker,
  getAllSkillTemplates,
  SKILL_ORDER,
  type RunCheckerResult,
} from "../index.js";

function writeFullSidecarFixture(dir: string): void {
  mkdirSync(join(dir, "src", "styles", "color"), { recursive: true });
  mkdirSync(join(dir, "src", "styles", "type"), { recursive: true });
  mkdirSync(join(dir, "src", "styles", "motion"), { recursive: true });

  writeFileSync(
    join(dir, "src", "styles", "surface.css"),
    "@layer surface { :root { --radius: 0.5rem; } }\n",
  );
  writeFileSync(
    join(dir, "src", "styles", "typeset.css"),
    ".typeset h1 { font-size: 2rem; color: #111; }\n",
  );

  writeFileSync(join(dir, "src", "styles", "color", "color.tailwind.css"), "@theme inline {}\n");
  writeFileSync(
    join(dir, "src", "styles", "color", "color.contract.json"),
    JSON.stringify({
      contractVersion: 1,
      socket: "color",
      specVersion: "1.6",
      standard: "shadcn",
      modes: ["light", "dark"],
      invertEnabled: true,
      tailwindV4Enabled: true,
      allowBlackWhiteScrims: true,
      scopes: {
        app: { paths: ["src/app/(app)/**", "src/components/app/**"], exclusiveTokens: ["rail-bg"] },
        landing: {
          paths: ["src/app/(marketing)/**", "src/components/landing/**"],
          exclusiveTokens: ["hero-glow"],
        },
      },
      ignorePaths: [],
    }),
  );

  writeFileSync(join(dir, "src", "styles", "type", "type.tailwind.css"), "@theme inline {}\n");
  writeFileSync(
    join(dir, "src", "styles", "type", "type.contract.json"),
    JSON.stringify({
      contractVersion: 1,
      socket: "type",
      specVersion: "1.9",
      quarantine: [".typeset"],
      tailwindV4Enabled: true,
      sharedRoles: ["title-sm", "body-sm", "body-xs", "mono-sm", "label", "caption", "eyebrow"],
      scopes: {
        app: { paths: ["src/app/(app)/**", "src/components/app/**"], exclusiveRoles: ["kpi"] },
        landing: {
          paths: ["src/app/(marketing)/**", "src/components/landing/**"],
          exclusiveRoles: ["heroDisplay"],
        },
      },
      ignorePaths: [],
    }),
  );

  writeFileSync(
    join(dir, "src", "styles", "motion", "motion.tailwind.css"),
    "@utility motion-micro {}\n",
  );
  writeFileSync(
    join(dir, "src", "styles", "motion", "motion.contract.json"),
    JSON.stringify({
      contractVersion: 1,
      socket: "motion",
      specVersion: "1.6",
      tailwindV4Enabled: true,
      scopes: {
        app: {
          paths: ["src/app/(app)/**", "src/components/app/**"],
          exclusiveAttributes: [],
          exclusiveExports: [],
        },
        landing: {
          paths: ["src/app/(marketing)/**", "src/components/landing/**"],
          exclusiveAttributes: ["data-motion-hero"],
          exclusiveExports: ["motionLandingPresets"],
        },
      },
      ignorePaths: [],
    }),
  );
}

function populateNoisyCleanCorpus(dir: string, count: number): void {
  mkdirSync(join(dir, "src", "components", "app"), { recursive: true });
  mkdirSync(join(dir, "src", "components", "landing"), { recursive: true });
  mkdirSync(join(dir, "src", "emails"), { recursive: true });
  mkdirSync(join(dir, "src", "app"), { recursive: true });

  // Ignored noisy files (must produce 0 violations)
  writeFileSync(
    join(dir, "src", "emails", "welcome.tsx"),
    `export function Welcome() { return <div style={{ color: "#123456", fontSize: "18px" }} className="bg-zinc-900" />; }\n`,
  );
  writeFileSync(
    join(dir, "src", "app", "opengraph-image.tsx"),
    `export default function Og() { return <div style={{ background: "#000000", fontSize: "64px" }} />; }\n`,
  );

  for (let i = 0; i < count; i++) {
    const isLanding = i % 3 === 0;
    const subDir = isLanding ? "landing" : "app";
    const fileName = join(dir, "src", "components", subDir, `Widget${i}.tsx`);
    const content = [
      `// Comment mentioning bg-zinc-900 transition-all text-sm #ff0000 stiffness: 400`,
      `const note${i} = "docs string: never use bg-red-500 or duration-300";`,
      `const shader${i} = glsl\`precision mediump float; void main() { gl_FragColor = vec4(1.0); /* #ff00ff */ }\`;`,
      `export function draw${i}(ctx: CanvasRenderingContext2D) { ctx.fillStyle = "#112233"; }`,
      `export function Widget${i}() {`,
      `  return (`,
      isLanding
        ? `    <section data-motion-hero data-type-role="heroDisplay" className="bg-card text-foreground border-border bg-hero-glow bg-black/50 text-center text-balance truncate motion-micro motion-press">`
        : `    <section data-type-role="kpi" className="bg-card text-muted-foreground border-border bg-rail-bg bg-black/50 text-balance truncate line-clamp-2 motion-micro motion-press">`,
      `      <svg viewBox="0 0 24 24"><path fill="#000000" stroke="#ffffff" d="M0 0h24v24H0z" /></svg>`,
      `      <p>Item ${i}</p>`,
      `    </section>`,
      `  );`,
      `}`,
    ].join("\n");
    writeFileSync(fileName, content);
  }
}

describe("packages/checker skills, standalone bundler & 300-file E2E benchmark", () => {
  it("ships exactly 6 collision-free, 100% unbranded core SKILL.md templates (including surface) and zero AGENTS.md", () => {
    const skills = getAllSkillTemplates();
    expect(skills.map((s) => s.name)).toEqual(SKILL_ORDER);
    expect(skills).toHaveLength(6);
    expect(skills.map((s) => s.name)).toContain("surface");

    for (const skill of skills) {
      expect(skill.targetPath).toBe(`~/.agents/skills/${skill.name}/SKILL.md`);
      expect(skill.targetPath).not.toContain("AGENTS.md");
      expect(skill.content).toMatch(/^---\nname: [a-z-]+\ndescription: .+\n---/);
      expect(skill.content).not.toMatch(/satisium/i);
      expect(skill.content).toContain("node scripts/check-design-contract.mjs");
      expect(skill.content).not.toContain("verify:design:fast");
    }

    const contractSkill = skills.find((s) => s.name === "design-contract");
    expect(contractSkill?.content).toContain("*.contract.json");
    expect(contractSkill?.content).toContain("Never hand-edit compiled");
  });

  it("bundles standalone zero-dep check-design-contract.mjs, achieves 0 false positives in <300ms across 300 noisy files, and catches 100% of 40 planted violations", async () => {
    const bundle = await buildStandaloneChecker();
    expect(bundle.startsWith("#!/usr/bin/env node")).toBe(true);

    // Confirm zero external npm imports inside standalone bundle (only node:* allowed)
    const importMatches = bundle.matchAll(/\bfrom\s+["']([^"']+)["']/g);
    for (const m of importMatches) {
      expect(m[1]).toMatch(/^node:/);
    }

    const dir = mkdtempSync(join(tmpdir(), "satisium-checker-e2e-"));
    try {
      mkdirSync(join(dir, "scripts"), { recursive: true });
      const scriptPath = join(dir, "scripts", "check-design-contract.mjs");
      writeFileSync(scriptPath, bundle, "utf8");
      writeFullSidecarFixture(dir);
      populateNoisyCleanCorpus(dir, 300);

      // 1. Clean 300-file noisy corpus: 0 false positives + <300ms tokenizer execution
      const cleanRun = spawnSync(process.execPath, [scriptPath, "--json", "--cwd", dir], {
        encoding: "utf8",
      });
      expect(cleanRun.status).toBe(0);
      const cleanReport = JSON.parse(cleanRun.stdout) as RunCheckerResult;
      expect(cleanReport.mode).toBe("sidecar");
      expect(cleanReport.filesChecked).toBe(300);
      expect(cleanReport.violations).toEqual([]);
      expect(cleanReport.elapsedMs).toBeLessThan(300);

      // 2. Plant 40 violations across all 5 layers (8 files x 5 violations each)
      for (let i = 0; i < 8; i++) {
        const plantedPath = join(dir, "src", "components", "app", `Planted${i}.tsx`);
        writeFileSync(
          plantedPath,
          [
            `export function Planted${i}() {`,
            `  return (`,
            `    <div data-type-role="heroDisplay" className="bg-zinc-900 text-sm transition-all rounded-[9px]">`,
            `      Planted ${i}`,
            `    </div>`,
            `  );`,
            `}`,
          ].join("\n"),
        );
      }

      const dirtyRun = spawnSync(process.execPath, [scriptPath, "--json", "--cwd", dir], {
        encoding: "utf8",
      });
      expect(dirtyRun.status).toBe(2);
      const dirtyReport = JSON.parse(dirtyRun.stdout) as RunCheckerResult;
      expect(dirtyReport.violations).toHaveLength(40);
      const ruleSet = new Set(dirtyReport.violations.map((v) => v.rule));
      expect(ruleSet.has("color/unregistered-palette")).toBe(true);
      expect(ruleSet.has("type/tailwind-size-utility")).toBe(true);
      expect(ruleSet.has("type/cross-scope-role")).toBe(true);
      expect(ruleSet.has("motion/transition-all")).toBe(true);
      expect(ruleSet.has("surface/arbitrary-bracket")).toBe(true);

      // 3. --warn exits 0 with warnings
      const warnRun = spawnSync(process.execPath, [scriptPath, "--warn", "--json", "--cwd", dir], {
        encoding: "utf8",
      });
      expect(warnRun.status).toBe(0);
      const warnReport = JSON.parse(warnRun.stdout) as RunCheckerResult;
      expect(warnReport.violations).toHaveLength(40);
      expect(warnReport.violations.every((v) => v.severity === "warning")).toBe(true);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("supports --changed / --staged git ratcheting, standalone guard mode, and contractVersion exit code 2", async () => {
    const bundle = await buildStandaloneChecker();
    const dir = mkdtempSync(join(tmpdir(), "satisium-checker-git-"));
    try {
      mkdirSync(join(dir, "scripts"), { recursive: true });
      mkdirSync(join(dir, "src"), { recursive: true });
      const scriptPath = join(dir, "scripts", "check-design-contract.mjs");
      writeFileSync(scriptPath, bundle, "utf8");

      // Initialize a clean git repo in standalone guard mode (no sidecars)
      execFileSync("git", ["init"], { cwd: dir, stdio: "ignore" });
      execFileSync("git", ["config", "user.email", "test@example.com"], {
        cwd: dir,
        stdio: "ignore",
      });
      execFileSync("git", ["config", "user.name", "Test"], { cwd: dir, stdio: "ignore" });

      // Committed brownfield dirty file
      writeFileSync(
        join(dir, "src", "Legacy.tsx"),
        `export const Legacy = () => <div className="bg-zinc-900" />;\n`,
      );
      execFileSync("git", ["add", "."], { cwd: dir, stdio: "ignore" });
      execFileSync("git", ["commit", "-m", "init"], { cwd: dir, stdio: "ignore" });

      // New clean staged file -> --staged and --changed both pass while full scan catches Legacy.tsx
      writeFileSync(
        join(dir, "src", "NewClean.tsx"),
        `export const NewClean = () => <div className="bg-card text-sm" />;\n`,
      );
      execFileSync("git", ["add", "src/NewClean.tsx"], { cwd: dir, stdio: "ignore" });

      const stagedClean = spawnSync(
        process.execPath,
        [scriptPath, "--staged", "--json", "--cwd", dir],
        {
          encoding: "utf8",
        },
      );
      expect(stagedClean.status).toBe(0);
      expect((JSON.parse(stagedClean.stdout) as RunCheckerResult).mode).toBe("guard");

      const fullGuard = spawnSync(process.execPath, [scriptPath, "--json", "--cwd", dir], {
        encoding: "utf8",
      });
      expect(fullGuard.status).toBe(2);
      expect((JSON.parse(fullGuard.stdout) as RunCheckerResult).violations).toHaveLength(1);

      // Write contractVersion: 2 sidecar -> must exit 2 with upgrade command
      mkdirSync(join(dir, "styles", "color"), { recursive: true });
      writeFileSync(
        join(dir, "styles", "color", "color.contract.json"),
        JSON.stringify({ contractVersion: 2, socket: "color" }),
      );
      const mismatch = spawnSync(process.execPath, [scriptPath, "--cwd", dir], {
        encoding: "utf8",
      });
      expect(mismatch.status).toBe(2);
      expect(mismatch.stderr).toContain("npx shadcn@latest add @satisium/guard");
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("defaults to correctness profile (0 taste errors, warning on bg-red-500), enables taste via --profile taste, enriches --json, and scans 219 files in <250ms", async () => {
    const bundle = await buildStandaloneChecker();
    const dir = mkdtempSync(join(tmpdir(), "satisium-checker-profiles-"));
    try {
      mkdirSync(join(dir, "scripts"), { recursive: true });
      const scriptPath = join(dir, "scripts", "check-design-contract.mjs");
      writeFileSync(scriptPath, bundle, "utf8");
      writeFullSidecarFixture(dir);
      mkdirSync(join(dir, "src", "components", "app"), { recursive: true });

      const fixturePath = join(dir, "src", "components", "app", "Sample.tsx");
      writeFileSync(
        fixturePath,
        [
          "export function Sample() {",
          "  return (",
          '    <Link href="/go" className="rounded-full px-4 bg-foreground text-background bg-red-500">Go</Link>',
          "  );",
          "}",
        ].join("\n"),
      );

      // Default profile is correctness: 0 errors, bg-red-500 is warning, taste rules absent
      const correctnessRun = spawnSync(process.execPath, [scriptPath, "--json", "--cwd", dir], {
        encoding: "utf8",
      });
      expect(correctnessRun.status).toBe(0);
      const correctnessReport = JSON.parse(correctnessRun.stdout) as RunCheckerResult;
      expect(correctnessReport.profile).toBe("correctness");
      expect(correctnessReport.violations).toHaveLength(1);
      const paletteWarning = correctnessReport.violations[0]!;
      expect(paletteWarning.rule).toBe("color/unregistered-palette");
      expect(paletteWarning.severity).toBe("warning");
      expect(paletteWarning.profile).toBe("correctness");
      expect(paletteWarning.line).toBe(3);
      expect(paletteWarning.column).toBeGreaterThan(1);
      expect(paletteWarning.endLine).toBe(3);
      expect(typeof paletteWarning.suggestion).toBe("string");

      // --profile taste catches pill <Link> and bg-foreground text-background
      const tasteRun = spawnSync(
        process.execPath,
        [scriptPath, "--profile", "taste", "--json", "--cwd", dir],
        { encoding: "utf8" },
      );
      expect(tasteRun.status).toBe(2);
      const tasteReport = JSON.parse(tasteRun.stdout) as RunCheckerResult;
      expect(tasteReport.profile).toBe("taste");
      const tasteRules = new Set(tasteReport.violations.map((v) => v.rule));
      expect(tasteRules.has("surface/no-pill-on-ui-primitives")).toBe(true);
      expect(tasteRules.has("color/no-foreground-cta-swap")).toBe(true);
      expect(tasteRules.has("color/unregistered-palette")).toBe(true);

      // 219-file benchmark must finish in <250ms
      rmSync(fixturePath);
      populateNoisyCleanCorpus(dir, 219);
      const benchRun = spawnSync(process.execPath, [scriptPath, "--json", "--cwd", dir], {
        encoding: "utf8",
      });
      expect(benchRun.status).toBe(0);
      const benchReport = JSON.parse(benchRun.stdout) as RunCheckerResult;
      expect(benchReport.filesChecked).toBe(219);
      expect(benchReport.elapsedMs).toBeLessThan(250);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
