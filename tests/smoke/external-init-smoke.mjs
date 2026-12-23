import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { existsSync, mkdtempSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import process from "node:process";
import { clearTimeout, setTimeout } from "node:timers";

const CLI_BIN = resolve("packages/cli/dist/bin.js");
const CHECKER_DIST = resolve("packages/checker/dist/cli-entry.js");
const MANIFEST = JSON.parse(readFileSync(resolve("packages/core/src/manifest.json"), "utf8"));
const EXPECTED_LAYER_DECL = `@layer ${MANIFEST.cascadeLayers.join(", ")};`;

function runNode(args, cwd, timeoutMs = 20000) {
  return new Promise((resolvePromise, rejectPromise) => {
    const child = spawn(process.execPath, args, {
      cwd,
      stdio: ["ignore", "pipe", "pipe"],
      env: { ...process.env, CI: "true", NO_COLOR: "1" },
    });

    let stdout = "";
    let stderr = "";
    let timedOut = false;

    const timer = setTimeout(() => {
      timedOut = true;
      child.kill("SIGKILL");
    }, timeoutMs);

    child.stdout.on("data", (chunk) => {
      stdout += String(chunk);
    });
    child.stderr.on("data", (chunk) => {
      stderr += String(chunk);
    });
    child.on("error", (err) => {
      clearTimeout(timer);
      rejectPromise(err);
    });
    child.on("close", (code, signal) => {
      clearTimeout(timer);
      if (timedOut) {
        rejectPromise(new Error(`Command timed out after ${timeoutMs}ms: node ${args.join(" ")}`));
        return;
      }
      resolvePromise({ status: code, signal, stdout, stderr });
    });
  });
}

function createViteFixture() {
  const dir = mkdtempSync(join(tmpdir(), "ext-vite-tw4-"));
  mkdirSync(join(dir, "src"), { recursive: true });
  writeFileSync(
    join(dir, "package.json"),
    `${JSON.stringify(
      {
        name: "acme-vite-app",
        private: true,
        type: "module",
        scripts: { dev: "vite", build: "vite build" },
        dependencies: { react: "^19.0.0", "react-dom": "^19.0.0" },
        devDependencies: { tailwindcss: "^4.0.0", vite: "^6.0.0" },
      },
      null,
      2,
    )}\n`,
  );
  writeFileSync(join(dir, "src/index.css"), '@import "tailwindcss";\n');
  writeFileSync(
    join(dir, "src/App.tsx"),
    [
      "export function App() {",
      '  return <main className="p-6"><h1 className="text-foreground">Hello Vite</h1></main>;',
      "}",
      "",
    ].join("\n"),
  );
  return dir;
}

function createMessyNextShadcnFixture() {
  const dir = mkdtempSync(join(tmpdir(), "ext-next-shadcn-"));
  mkdirSync(join(dir, "src/app"), { recursive: true });
  mkdirSync(join(dir, "src/components/ui"), { recursive: true });
  writeFileSync(
    join(dir, "package.json"),
    `${JSON.stringify(
      {
        name: "acme-next-app",
        private: true,
        scripts: { dev: "next dev", build: "next build" },
        dependencies: { next: "15.0.0", react: "19.0.0", "react-dom": "19.0.0" },
        devDependencies: { tailwindcss: "^4.0.0" },
      },
      null,
      2,
    )}\n`,
  );
  writeFileSync(join(dir, "src/app/globals.css"), '@import "tailwindcss";\n');
  writeFileSync(
    join(dir, "src/components/ui/button.tsx"),
    [
      "export function Button({ children, className = '' }: { children: React.ReactNode; className?: string }) {",
      "  return <button className={`px-4 py-2 ${className}`}>{children}</button>;",
      "}",
      "",
    ].join("\n"),
  );
  writeFileSync(
    join(dir, "src/app/page.tsx"),
    [
      'import { Button } from "../components/ui/button";',
      "export default function Page() {",
      "  return (",
      '    <main className="bg-zinc-900 p-8">',
      '      <Button className="rounded-full">Get Started</Button>',
      "    </main>",
      "  );",
      "}",
      "",
    ].join("\n"),
  );
  return dir;
}

async function verifyInitIdempotent(dir, cssRel, label) {
  // First init
  const first = await runNode([CLI_BIN, "init", "--cwd", dir], dir);
  assert.equal(first.status, 0, `${label} first init failed: ${first.stderr}`);
  assert.match(first.stdout, /\+.*@layer theme, base, surface/);
  assert.match(first.stdout, /--- a\//);
  assert.match(first.stdout, /\+\+\+ b\//);

  const cssAfterFirst = readFileSync(join(dir, cssRel), "utf8");
  assert.equal(
    cssAfterFirst.split(/\r?\n/)[0],
    EXPECTED_LAYER_DECL,
    `${label} expected 12-layer declaration on line 1`,
  );

  for (const name of [
    "surface.config.ts",
    "color.config.ts",
    "type.config.ts",
    "motion.config.ts",
  ]) {
    assert.equal(existsSync(join(dir, "design-system", name)), true, `${label} missing ${name}`);
  }
  assert.match(
    readFileSync(join(dir, "design-system/color.config.ts"), "utf8"),
    /lockPalette:\s*false/,
  );
  assert.match(
    readFileSync(join(dir, "design-system/surface.config.ts"), "utf8"),
    /scrollbar:\s*false/,
  );

  const pkg = JSON.parse(readFileSync(join(dir, "package.json"), "utf8"));
  assert.equal(pkg.scripts["design:build"], "satisium build");
  assert.equal(pkg.scripts["design:dev"], "satisium dev");

  const skillPath = join(dir, ".agents/skills/design-authoring/SKILL.md");
  assert.equal(existsSync(skillPath), true, `${label} missing design-authoring skill`);

  assert.equal(existsSync(join(dir, "src/styles/color/color.generated.css")), true);
  assert.equal(existsSync(join(dir, "src/styles/type/type.generated.css")), true);
  assert.equal(existsSync(join(dir, "src/styles/motion/motion.generated.css")), true);
  assert.equal(existsSync(join(dir, "src/styles/surface/surface.generated.css")), true);

  // Simulate user tweaks across config and skill before second init
  const surfaceConfigPath = join(dir, "design-system/surface.config.ts");
  const tweakedSurface = readFileSync(surfaceConfigPath, "utf8").replace(
    'radius: "0.5rem"',
    'radius: "0.75rem"',
  );
  writeFileSync(surfaceConfigPath, tweakedSurface);
  const tweakedSkill = `${readFileSync(skillPath, "utf8")}\n<!-- user-note -->\n`;
  writeFileSync(skillPath, tweakedSkill);

  // Second init must be idempotent and non-destructive
  const second = await runNode([CLI_BIN, "init", "--cwd", dir], dir);
  assert.equal(second.status, 0, `${label} second init failed: ${second.stderr}`);
  assert.match(second.stdout, /already present/);
  assert.match(second.stdout, /0 config\(s\) created, 4 preserved/);

  const cssAfterSecond = readFileSync(join(dir, cssRel), "utf8");
  assert.equal(cssAfterSecond, cssAfterFirst, `${label} CSS mutated on second init`);
  assert.equal(
    readFileSync(surfaceConfigPath, "utf8"),
    tweakedSurface,
    `${label} user config tweak was overwritten`,
  );
  assert.equal(
    readFileSync(skillPath, "utf8"),
    tweakedSkill,
    `${label} user skill tweak was overwritten`,
  );
  assert.match(
    readFileSync(join(dir, "src/styles/surface/surface.generated.css"), "utf8"),
    /--radius: 0\.75rem;/,
  );
}

function listFilesRecursive(dir, base = dir) {
  const entries = readdirSync(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const abs = join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...listFilesRecursive(abs, base));
    } else {
      files.push(abs.slice(base.length + 1).replace(/\\/g, "/"));
    }
  }
  return files.sort();
}

async function verifyInitDryRunReadOnly() {
  const dir = mkdtempSync(join(tmpdir(), "ext-init-dry-run-"));
  try {
    mkdirSync(join(dir, "src/app"), { recursive: true });
    const rawPkg =
      '{\n  "name": "caf\\u00e9-app",\n  "private": true,\n  "scripts": { "dev": "next dev" }\n}\n';
    const rawCss = '@import "tailwindcss";\n';
    const pkgPath = join(dir, "package.json");
    const cssPath = join(dir, "src/app/globals.css");
    writeFileSync(pkgPath, rawPkg, "utf8");
    writeFileSync(cssPath, rawCss, "utf8");

    const beforeFiles = listFilesRecursive(dir);
    const res = await runNode([CLI_BIN, "init", "--cwd", dir, "--dry-run"], dir);
    assert.equal(res.status, 0, `dry-run init failed: ${res.stderr}`);
    assert.match(res.stdout, /Dry run: no files written/);
    assert.match(res.stdout, /4 config\(s\) would be created/);
    assert.match(res.stdout, /package\.json would add script\(s\): design:build, design:dev/);
    assert.match(res.stdout, /skill would create \.agents\/skills\/design-authoring\/SKILL\.md/);

    const afterFiles = listFilesRecursive(dir);
    assert.deepEqual(afterFiles, beforeFiles, "dry-run created or removed files");
    assert.equal(
      readFileSync(pkgPath, "utf8"),
      rawPkg,
      "dry-run mutated package.json (including \\u00e9 escape)",
    );
    assert.equal(readFileSync(cssPath, "utf8"), rawCss, "dry-run mutated target CSS");
    assert.equal(existsSync(join(dir, "design-system")), false);
    assert.equal(existsSync(join(dir, ".agents")), false);
    assert.equal(existsSync(join(dir, "src/styles")), false);
    process.stdout.write("External smoke fixture passed: init --dry-run is strictly read-only.\n");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

async function runExternalInitSmoke() {
  if (!existsSync(CLI_BIN)) {
    throw new Error(`Missing ${CLI_BIN}. Run "pnpm build" first.`);
  }
  if (!existsSync(CHECKER_DIST)) {
    throw new Error(`Missing ${CHECKER_DIST}. Run "pnpm build" first.`);
  }

  // Verify stubbed platform commands fail cleanly with explicit message
  for (const stubCmd of ["add", "adopt", "eject", "login", "logout"]) {
    const res = await runNode([CLI_BIN, stubCmd], process.cwd());
    assert.equal(res.status, 1, `Expected exit 1 for stub command "${stubCmd}"`);
    assert.match(res.stderr, /not implemented yet/i);
  }

  // 0. Dry-run must perform zero filesystem writes (including preserving \u00e9 in package.json)
  await verifyInitDryRunReadOnly();

  // 1. Fresh Vite + React + Tailwind v4 app
  const viteDir = createViteFixture();
  try {
    await verifyInitIdempotent(viteDir, "src/index.css", "vite-tw4");
    process.stdout.write("External smoke fixture passed: fresh Vite + React + Tailwind v4.\n");
  } finally {
    rmSync(viteDir, { recursive: true, force: true });
  }

  // 2. Messy Next.js + shadcn app (bg-zinc-900 + pill button)
  const nextDir = createMessyNextShadcnFixture();
  try {
    await verifyInitIdempotent(nextDir, "src/app/globals.css", "next-shadcn-messy");

    // Default --profile correctness must exit 0 (no false positives on pill buttons or Tailwind palette)
    const checkDefault = await runNode([CHECKER_DIST, "--profile", "correctness"], nextDir);
    assert.equal(
      checkDefault.status,
      0,
      `Expected correctness profile exit 0 on messy fixture, got ${checkDefault.status}:\n${checkDefault.stdout}\n${checkDefault.stderr}`,
    );
    assert.doesNotMatch(checkDefault.stderr, /no-pill-on-ui-primitives/);
    assert.doesNotMatch(checkDefault.stdout, /no-pill-on-ui-primitives/);

    process.stdout.write(
      "External smoke fixture passed: messy Next.js + shadcn (correctness profile exit 0).\n",
    );
  } finally {
    rmSync(nextDir, { recursive: true, force: true });
  }
}

runExternalInitSmoke()
  .then(() => {
    process.stdout.write("All external init smoke fixtures passed.\n");
  })
  .catch((err) => {
    process.stderr.write(`${err instanceof Error ? (err.stack ?? err.message) : String(err)}\n`);
    process.exit(1);
  });
