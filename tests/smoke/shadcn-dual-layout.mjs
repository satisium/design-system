import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { existsSync, mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import http from "node:http";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import process from "node:process";
import { clearTimeout, setTimeout } from "node:timers";

const DIST_DIR = resolve("packages/registry/dist");

function resolveShadcnBinPath() {
  const req = createRequire(resolve("packages/registry/package.json"));
  const shadcnMain = req.resolve("shadcn");
  let dir = dirname(shadcnMain);
  while (!existsSync(join(dir, "package.json"))) {
    const parent = dirname(dir);
    if (parent === dir) {
      throw new Error("Could not locate shadcn package.json.");
    }
    dir = parent;
  }
  const pkg = JSON.parse(readFileSync(join(dir, "package.json"), "utf8"));
  const binRel = typeof pkg.bin === "string" ? pkg.bin : pkg.bin?.shadcn;
  if (!binRel) {
    throw new Error("Could not resolve shadcn CLI binary.");
  }
  return resolve(dir, binRel);
}

function runProcess(cmd, args, cwd, timeoutMs = 20000) {
  return new Promise((resolvePromise, rejectPromise) => {
    const child = spawn(cmd, args, {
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
        rejectPromise(
          new Error(`Command timed out after ${timeoutMs}ms: ${cmd} ${args.join(" ")}`),
        );
        return;
      }
      resolvePromise({ status: code, signal, stdout, stderr });
    });
  });
}

function createNextFixture(layout) {
  const dir = mkdtempSync(join(tmpdir(), `satisium-smoke-${layout}-`));
  const isSrc = layout === "src";

  mkdirSync(join(dir, isSrc ? "src/app" : "app"), { recursive: true });
  mkdirSync(join(dir, isSrc ? "src/components/app" : "components/app"), { recursive: true });

  const initialPackageJson = {
    name: `fixture-${layout}`,
    private: true,
    dependencies: {
      next: "15.0.0",
      react: "19.0.0",
      "react-dom": "19.0.0",
    },
    devDependencies: {
      tailwindcss: "^4.0.0",
    },
  };

  writeFileSync(join(dir, "package.json"), `${JSON.stringify(initialPackageJson, null, 2)}\n`);
  writeFileSync(join(dir, "pnpm-lock.yaml"), "lockfileVersion: '9.0'\n");
  writeFileSync(
    join(dir, "tsconfig.json"),
    `${JSON.stringify(
      {
        compilerOptions: {
          paths: { "@/*": [isSrc ? "./src/*" : "./*"] },
        },
      },
      null,
      2,
    )}\n`,
  );
  writeFileSync(
    join(dir, "components.json"),
    `${JSON.stringify(
      {
        $schema: "https://ui.shadcn.com/schema.json",
        style: "new-york",
        rsc: true,
        tsx: true,
        tailwind: {
          config: "",
          css: isSrc ? "src/app/globals.css" : "app/globals.css",
          baseColor: "neutral",
          cssVariables: true,
        },
        aliases: {
          components: "@/components",
          utils: "@/lib/utils",
          ui: "@/components/ui",
          lib: "@/lib",
          hooks: "@/hooks",
        },
      },
      null,
      2,
    )}\n`,
  );
  writeFileSync(
    join(dir, isSrc ? "src/app/globals.css" : "app/globals.css"),
    '@import "tailwindcss";\n',
  );
  writeFileSync(
    join(dir, isSrc ? "src/components/app/AppCard.tsx" : "components/app/AppCard.tsx"),
    [
      "export function AppCard() {",
      "  return (",
      '    <section className="bg-card text-foreground border-border motion-micro motion-press">',
      '      <h2 data-type-role="eyebrow">Revenue</h2>',
      '      <p data-type-role="kpi">$42,000</p>',
      "    </section>",
      "  );",
      "}",
      "",
    ].join("\n"),
  );

  return { dir, initialDependencies: initialPackageJson.dependencies };
}

function assertZeroAddedDeps(dir, initialDependencies) {
  const pkg = JSON.parse(readFileSync(join(dir, "package.json"), "utf8"));
  assert.deepEqual(
    pkg.dependencies,
    initialDependencies,
    `Expected zero added runtime dependencies in ${dir}/package.json`,
  );
}

function assertNoPhantomSrc(dir, layout) {
  if (layout === "root") {
    assert.equal(
      existsSync(join(dir, "src")),
      false,
      `Phantom src/ directory was created in root-layout fixture ${dir}`,
    );
  }
}

async function runSmokeSuite() {
  if (!existsSync(join(DIST_DIR, "ds", "registry.json"))) {
    throw new Error(
      `Missing ${join(DIST_DIR, "ds", "registry.json")}. Run "pnpm registry:build" first.`,
    );
  }

  const shadcnBin = resolveShadcnBinPath();
  const server = http.createServer((req, res) => {
    const rel = (req.url ?? "/").replace(/^\/+/, "");
    const abs = join(DIST_DIR, rel);
    if (!existsSync(abs)) {
      res.writeHead(404, { "Content-Type": "application/json; charset=utf-8" });
      res.end(JSON.stringify({ error: "not found" }));
      return;
    }
    res.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
    res.end(readFileSync(abs));
  });

  await new Promise((resolveListen) => server.listen(0, "127.0.0.1", resolveListen));
  const address = server.address();
  if (!address || typeof address === "string") {
    server.close();
    throw new Error("Failed to bind local smoke HTTP server.");
  }
  const baseUrl = `http://127.0.0.1:${address.port}`;

  try {
    for (const layout of ["src", "root"]) {
      const stylePrefix = layout === "src" ? "src/styles" : "styles";

      // 1. Standalone /ds/guard.json install
      {
        const { dir, initialDependencies } = createNextFixture(layout);
        try {
          const addGuard = await runProcess(
            process.execPath,
            [shadcnBin, "add", `${baseUrl}/ds/guard.json`, "--yes", "--overwrite", "--cwd", dir],
            dir,
          );
          assert.equal(addGuard.status, 0, `guard.json add failed (${layout}): ${addGuard.stderr}`);
          assert.equal(existsSync(join(dir, "scripts/check-design-contract.mjs")), true);
          assert.equal(existsSync(join(dir, ".agents/skills/design-contract/SKILL.md")), true);
          assert.equal(existsSync(join(dir, "AGENTS.md")), false);
          assertNoPhantomSrc(dir, layout);
          assertZeroAddedDeps(dir, initialDependencies);

          const check = await runProcess(
            process.execPath,
            ["scripts/check-design-contract.mjs"],
            dir,
          );
          assert.equal(check.status, 0, `guard check failed (${layout}): ${check.stderr}`);
        } finally {
          rmSync(dir, { recursive: true, force: true });
        }
      }

      // 2. Composable /ds/color.json followed by /ds/type.json preserves both contracts
      {
        const { dir, initialDependencies } = createNextFixture(layout);
        try {
          const addColor = await runProcess(
            process.execPath,
            [shadcnBin, "add", `${baseUrl}/ds/color.json`, "--yes", "--overwrite", "--cwd", dir],
            dir,
          );
          assert.equal(addColor.status, 0, `color.json add failed (${layout}): ${addColor.stderr}`);

          const addType = await runProcess(
            process.execPath,
            [shadcnBin, "add", `${baseUrl}/ds/type.json`, "--yes", "--overwrite", "--cwd", dir],
            dir,
          );
          assert.equal(addType.status, 0, `type.json add failed (${layout}): ${addType.stderr}`);

          assert.equal(existsSync(join(dir, `${stylePrefix}/color/color.contract.json`)), true);
          assert.equal(existsSync(join(dir, `${stylePrefix}/type/type.contract.json`)), true);
          assertNoPhantomSrc(dir, layout);
          assertZeroAddedDeps(dir, initialDependencies);

          const cleanCheck = await runProcess(
            process.execPath,
            ["scripts/check-design-contract.mjs"],
            dir,
          );
          assert.equal(
            cleanCheck.status,
            0,
            `color+type clean check failed (${layout}): ${cleanCheck.stderr}`,
          );

          // Plant a Color violation to prove installing type.json preserved Color enforcement
          const badFile = join(
            dir,
            layout === "src" ? "src/components/app/BadColor.tsx" : "components/app/BadColor.tsx",
          );
          writeFileSync(
            badFile,
            'export const BadColor = () => <div className="bg-zinc-900" />;\n',
          );
          const badCheck = await runProcess(
            process.execPath,
            ["scripts/check-design-contract.mjs"],
            dir,
          );
          assert.equal(badCheck.status, 2, `Expected color violation exit 2 (${layout})`);
          assert.match(badCheck.stderr, /color\/unregistered-palette/);
        } finally {
          rmSync(dir, { recursive: true, force: true });
        }
      }

      // 3. Full /ds/system.json install + preset-neutral -> preset-editorial zero-JSX hot-swap
      {
        const { dir, initialDependencies } = createNextFixture(layout);
        try {
          const addSystem = await runProcess(
            process.execPath,
            [shadcnBin, "add", `${baseUrl}/ds/system.json`, "--yes", "--overwrite", "--cwd", dir],
            dir,
          );
          assert.equal(
            addSystem.status,
            0,
            `system.json add failed (${layout}): ${addSystem.stderr}`,
          );
          assertNoPhantomSrc(dir, layout);
          assertZeroAddedDeps(dir, initialDependencies);
          assert.equal(existsSync(join(dir, "AGENTS.md")), false);
          assert.equal(existsSync(join(dir, `${stylePrefix}/surface/surface.generated.css`)), true);
          assert.match(
            readFileSync(join(dir, `${stylePrefix}/surface/surface.generated.css`), "utf8"),
            /--radius: 0\.5rem;/,
          );

          const checkerBefore = readFileSync(
            join(dir, "scripts/check-design-contract.mjs"),
            "utf8",
          );
          const skillBefore = readFileSync(
            join(dir, ".agents/skills/design-contract/SKILL.md"),
            "utf8",
          );

          const preSwapCheck = await runProcess(
            process.execPath,
            ["scripts/check-design-contract.mjs"],
            dir,
          );
          assert.equal(
            preSwapCheck.status,
            0,
            `system pre-swap check failed (${layout}): ${preSwapCheck.stderr}`,
          );

          // Hot-swap to preset-editorial (styles-only isolation)
          const swapEditorial = await runProcess(
            process.execPath,
            [
              shadcnBin,
              "add",
              `${baseUrl}/ds/preset-editorial.json`,
              "--yes",
              "--overwrite",
              "--cwd",
              dir,
            ],
            dir,
          );
          assert.equal(
            swapEditorial.status,
            0,
            `preset-editorial hot-swap failed (${layout}): ${swapEditorial.stderr}`,
          );

          // Confirm zero scripts/ or .agents/skills/ files were listed or modified during preset swap
          assert.doesNotMatch(swapEditorial.stdout, /scripts\/check-design-contract\.mjs/);
          assert.doesNotMatch(swapEditorial.stdout, /\.agents\/skills\//);
          assert.equal(
            readFileSync(join(dir, "scripts/check-design-contract.mjs"), "utf8"),
            checkerBefore,
          );
          assert.equal(
            readFileSync(join(dir, ".agents/skills/design-contract/SKILL.md"), "utf8"),
            skillBefore,
          );

          // Confirm visual identity switched (surface radius + editorial serif display font)
          assert.match(
            readFileSync(join(dir, `${stylePrefix}/surface/surface.generated.css`), "utf8"),
            /--radius: 0\.25rem;/,
          );
          assert.match(
            readFileSync(join(dir, `${stylePrefix}/type/type.generated.css`), "utf8"),
            /--font-newsreader/,
          );
          assertNoPhantomSrc(dir, layout);
          assertZeroAddedDeps(dir, initialDependencies);

          // Zero JSX edits: exact same AppCard.tsx passes verification after hot-swap
          const postSwapCheck = await runProcess(
            process.execPath,
            ["scripts/check-design-contract.mjs"],
            dir,
          );
          assert.equal(
            postSwapCheck.status,
            0,
            `post-swap check failed (${layout}): ${postSwapCheck.stderr}`,
          );
        } finally {
          rmSync(dir, { recursive: true, force: true });
        }
      }

      process.stdout.write(`Layer 4 dual-layout shadcn smoke passed for layout="${layout}".\n`);
    }
  } finally {
    server.close();
  }
}

runSmokeSuite()
  .then(() => {
    process.stdout.write("All Layer 4 dual-layout shadcn CLI smoke checks passed.\n");
  })
  .catch((err) => {
    process.stderr.write(`${err instanceof Error ? (err.stack ?? err.message) : String(err)}\n`);
    process.exit(1);
  });
