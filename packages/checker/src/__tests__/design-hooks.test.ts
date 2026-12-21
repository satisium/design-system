import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { buildStandaloneChecker } from "../index.js";

const REPO_ROOT = resolve(import.meta.dirname, "../../../..");
const PRE_TOOL_HOOK = join(REPO_ROOT, ".agents", "hooks", "design-pre-tool.mjs");
const STOP_HOOK = join(REPO_ROOT, ".agents", "hooks", "design-stop.mjs");

function runHook(scriptPath: string, payload: unknown): Record<string, unknown> {
  const res = spawnSync(process.execPath, [scriptPath], {
    input: JSON.stringify(payload),
    encoding: "utf8",
  });
  expect(res.status).toBe(0);
  return JSON.parse(res.stdout.trim()) as Record<string, unknown>;
}

describe("Antigravity .agents lifecycle hooks", () => {
  it("gates UI edits on reading all 5 domain skills while allowing non-UI files", () => {
    const dir = mkdtempSync(join(tmpdir(), "satisium-pre-tool-"));
    try {
      const repo = join(dir, "app");
      const artifactDir = join(dir, "artifacts");
      const transcriptPath = join(dir, "transcript.jsonl");
      mkdirSync(join(repo, ".agents", "skills", "design-contract"), { recursive: true });
      mkdirSync(join(repo, "src", "components"), { recursive: true });
      mkdirSync(artifactDir, { recursive: true });
      writeFileSync(join(repo, ".agents", "skills", "design-contract", "SKILL.md"), "# skill\n");
      writeFileSync(
        join(repo, "src", "components", "Card.tsx"),
        "export const Card = () => null;\n",
      );
      writeFileSync(transcriptPath, "", "utf8");

      // 1. Non-UI file passes immediately
      const allowMd = runHook(PRE_TOOL_HOOK, {
        conversationId: "conv-1",
        artifactDirectoryPath: artifactDir,
        transcriptPath,
        toolCall: { name: "edit_file", args: { Path: join(repo, "README.md") } },
      });
      expect(allowMd).toEqual({ decision: "allow" });

      // 2. UI file denied before skills are read
      const denyUi = runHook(PRE_TOOL_HOOK, {
        conversationId: "conv-1",
        artifactDirectoryPath: artifactDir,
        transcriptPath,
        toolCall: { name: "edit_file", args: { Path: join(repo, "src/components/Card.tsx") } },
      });
      expect(denyUi.decision).toBe("deny");
      expect(String(denyUi.reason)).toContain(".agents/skills/design-contract/SKILL.md");
      expect(String(denyUi.reason)).toContain(".agents/skills/surface/SKILL.md");

      // 3. Populate transcript with all 5 required skill reads -> allowed & touched repo recorded
      const lines = ["design-contract", "color", "typography", "motion", "surface"].map((s) =>
        JSON.stringify({ tool: "read_file", path: `${repo}/.agents/skills/${s}/SKILL.md` }),
      );
      writeFileSync(transcriptPath, `${lines.join("\n")}\n`, "utf8");

      const allowUi = runHook(PRE_TOOL_HOOK, {
        conversationId: "conv-1",
        artifactDirectoryPath: artifactDir,
        transcriptPath,
        toolCall: { name: "edit_file", args: { Path: join(repo, "src/components/Card.tsx") } },
      });
      expect(allowUi).toEqual({ decision: "allow" });

      const touchedFile = join(artifactDir, "scratch", "design_touched_repos_conv-1.json");
      expect(existsSync(touchedFile)).toBe(true);
      expect(JSON.parse(readFileSync(touchedFile, "utf8"))).toEqual([repo]);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("blocks stop on dirty UI contract violations and stays silent when clean or continuing", async () => {
    const bundle = await buildStandaloneChecker();
    const dir = mkdtempSync(join(tmpdir(), "satisium-stop-hook-"));
    try {
      mkdirSync(join(dir, "scripts"), { recursive: true });
      mkdirSync(join(dir, "src", "styles", "color"), { recursive: true });
      mkdirSync(join(dir, "src", "components"), { recursive: true });
      writeFileSync(join(dir, "scripts", "check-design-contract.mjs"), bundle, "utf8");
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
          allowBlackWhiteScrims: false,
          scopes: {},
          ignorePaths: [],
        }),
      );
      writeFileSync(
        join(dir, "src", "styles", "color", "color.tailwind.css"),
        "@theme inline {}\n",
      );

      execFileSync("git", ["init"], { cwd: dir, stdio: "ignore" });
      execFileSync("git", ["config", "user.email", "test@example.com"], {
        cwd: dir,
        stdio: "ignore",
      });
      execFileSync("git", ["config", "user.name", "Test"], { cwd: dir, stdio: "ignore" });
      execFileSync("git", ["add", "."], { cwd: dir, stdio: "ignore" });
      execFileSync("git", ["commit", "-m", "init"], { cwd: dir, stdio: "ignore" });

      // 1. Clean repo -> {}
      expect(
        runHook(STOP_HOOK, {
          conversationId: "conv-2",
          workspacePaths: [dir],
          terminationReason: "NO_TOOL_CALL",
          continuationActive: false,
        }),
      ).toEqual({});

      // 2. Dirty violating UI file -> continue with details
      writeFileSync(
        join(dir, "src", "components", "Bad.tsx"),
        `export const Bad = () => <div className="bg-zinc-900" />;\n`,
      );
      const cont = runHook(STOP_HOOK, {
        conversationId: "conv-2",
        workspacePaths: [dir],
        terminationReason: "NO_TOOL_CALL",
        continuationActive: false,
      });
      expect(cont.decision).toBe("continue");
      expect(String(cont.reason)).toContain("color/unregistered-palette");

      // 3. continuationActive guard -> {} (prevents infinite loop)
      expect(
        runHook(STOP_HOOK, {
          conversationId: "conv-2",
          workspacePaths: [dir],
          terminationReason: "NO_TOOL_CALL",
          continuationActive: true,
        }),
      ).toEqual({});
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
