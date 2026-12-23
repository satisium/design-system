#!/usr/bin/env node
import process from "node:process";
import { DesignSystemError } from "@satisium/design-core";
import { runBuildCommand } from "./commands/ds/build.js";
import { startDevWatcher } from "./commands/ds/dev.js";
import {
  isStubPlatformCommand,
  runInitCommand,
  runStubPlatformCommand,
} from "./commands/platform/index.js";
import { CliError } from "./lib/errors.js";
import { redactSecrets } from "./lib/redact.js";

interface ParsedCliArgs {
  readonly command: string | undefined;
  readonly cwd: string;
  readonly cssPath: string | undefined;
  readonly dryRun: boolean;
  readonly check: boolean;
  readonly json: boolean;
  readonly silent: boolean;
  readonly offline: boolean;
  readonly help: boolean;
}

function parseCliArgs(argv: readonly string[]): ParsedCliArgs {
  let command: string | undefined;
  let cwd = process.cwd();
  let cssPath: string | undefined;
  let dryRun = false;
  let check = false;
  let json = false;
  let silent = false;
  let offline = false;
  let help = false;

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]!;
    if (arg === "--dry-run") {
      dryRun = true;
    } else if (arg === "--check") {
      check = true;
    } else if (arg === "--json") {
      json = true;
    } else if (arg === "--silent") {
      silent = true;
    } else if (arg === "--offline") {
      offline = true;
    } else if (arg === "--help" || arg === "-h") {
      help = true;
    } else if (arg === "--cwd" && argv[i + 1]) {
      cwd = argv[i + 1]!;
      i += 1;
    } else if (arg.startsWith("--cwd=")) {
      cwd = arg.slice("--cwd=".length);
    } else if (arg === "--css" && argv[i + 1]) {
      cssPath = argv[i + 1]!;
      i += 1;
    } else if (arg.startsWith("--css=")) {
      cssPath = arg.slice("--css=".length);
    } else if (!arg.startsWith("-") && command === undefined) {
      command = arg;
    }
  }

  return { command, cwd, cssPath, dryRun, check, json, silent, offline, help };
}

function printHelp(): void {
  process.stdout.write(
    [
      "Usage: satisium <command> [options]",
      "",
      "Commands:",
      "  init        Idempotently initialize design-system configs, 12-layer CSS declaration, and skill",
      "  build       Compile design-system/*.config.ts into generated CSS/TS/JSON artifacts",
      "  dev         Watch design-system/**, local extends, and fonts with 120ms debounce",
      "  add         (reserved / not implemented yet)",
      "  adopt       (reserved / not implemented yet)",
      "  eject       (reserved / not implemented yet)",
      "  login       (reserved / not implemented yet)",
      "  logout      (reserved / not implemented yet)",
      "",
      "Options:",
      "  --cwd <dir> Target workspace root directory",
      "  --css <p>   Explicit global CSS entry path for `init`",
      "  --dry-run   Compile in memory without writing files",
      "  --check     Compare in-memory build byte-for-byte against disk (exit 2 on drift)",
      "  --json      Emit single JSON object to stdout (diagnostics on stderr)",
      "  --silent    Suppress non-error stdout output",
      "  --offline   Forbid remote https:// JSON extends fetches",
      "  -h, --help  Show this help message",
      "",
    ].join("\n"),
  );
}

async function main(): Promise<void> {
  const args = parseCliArgs(process.argv.slice(2));

  if (args.help || !args.command) {
    printHelp();
    process.exit(0);
  }

  if (args.command === "init") {
    const result = await runInitCommand({
      cwd: args.cwd,
      cssPath: args.cssPath,
      dryRun: args.dryRun,
      offline: args.offline,
      silent: args.silent,
    });

    if (args.json) {
      process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
    } else if (!args.silent) {
      if (result.cssChanged && result.cssDiff) {
        process.stdout.write(`${result.cssDiff}\n`);
      } else {
        process.stdout.write(`CSS layer declaration already present in ${result.cssFile}.\n`);
      }
      if (args.dryRun) {
        const wouldWriteCount = result.build.files.filter((f) => f.status === "would-write").length;
        const skillNote = result.skillInstalled
          ? `skill would create ${result.skillInstalled}`
          : `skill preserved (${result.skillPreserved})`;
        const pkgNote = result.packageJsonUpdated
          ? `package.json would add script(s): ${result.scriptsAdded.join(", ")}`
          : "package.json unchanged";
        process.stdout.write(
          `Dry run: no files written (${result.configsCreated.length} config(s) would be created, ${result.configsPreserved.length} preserved, ${pkgNote}, ${skillNote}, ${result.build.files.length} build file(s) inspected, ${wouldWriteCount} would-write).\n`,
        );
      } else {
        process.stdout.write(
          `Initialized design system (${result.configsCreated.length} config(s) created, ${result.configsPreserved.length} preserved, ${result.build.files.length} generated file(s)).\n`,
        );
      }
    }

    process.exit(result.exitCode);
  }

  if (isStubPlatformCommand(args.command)) {
    runStubPlatformCommand(args.command);
  }

  if (args.command === "build") {
    const result = await runBuildCommand({
      cwd: args.cwd,
      dryRun: args.dryRun,
      check: args.check,
      json: args.json,
      silent: args.silent,
      offline: args.offline,
    });

    for (const diag of result.diagnostics) {
      process.stderr.write(redactSecrets(`[${diag.level}] (${diag.code}) ${diag.message}\n`));
    }

    if (args.json) {
      process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
    } else if (!args.silent) {
      if (result.exitCode === 2) {
        process.stderr.write(
          `Design system drift detected in ${result.driftedFiles.length} file(s): ${result.driftedFiles.join(", ")}\n`,
        );
      } else {
        const writtenCount = result.files.filter((f) => f.status === "written").length;
        process.stdout.write(
          `Built ${result.sockets.length} socket(s) (${result.files.length} file(s), ${writtenCount} written) in ${result.elapsedMs}ms.\n`,
        );
      }
    }

    process.exit(result.exitCode);
  }

  if (args.command === "dev") {
    const handle = await startDevWatcher({
      cwd: args.cwd,
      offline: args.offline,
      onBuild(res) {
        if (!args.silent) {
          process.stdout.write(
            `[dev] Built ${res.sockets.length} socket(s) (${res.files.length} file(s)) in ${res.elapsedMs}ms.\n`,
          );
        }
      },
      onError(err) {
        const msg = err instanceof Error ? err.message : String(err);
        process.stderr.write(redactSecrets(`[dev] Build error: ${msg}\n`));
      },
    });

    const shutdown = (): void => {
      handle.close();
      process.exit(0);
    };
    process.on("SIGINT", shutdown);
    process.on("SIGTERM", shutdown);
    return;
  }

  throw new CliError(
    1,
    "UNKNOWN_COMMAND",
    `Unknown command "${args.command}". Supported commands: init, build, dev.`,
  );
}

main().catch((err: unknown) => {
  if (err instanceof CliError) {
    process.stderr.write(redactSecrets(`Error (${err.code}): ${err.message}\n`));
    process.exit(err.exitCode);
  }
  if (err instanceof DesignSystemError) {
    process.stderr.write(redactSecrets(`Contract error (${err.code}): ${err.message}\n`));
    process.exit(2);
  }
  const msg = err instanceof Error ? err.message : String(err);
  process.stderr.write(redactSecrets(`Unexpected CLI error: ${msg}\n`));
  process.exit(1);
});
