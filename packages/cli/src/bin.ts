#!/usr/bin/env node
import process from "node:process";
import { DesignSystemError } from "@satisium/design-core";
import { runBuildCommand } from "./commands/ds/build.js";
import { startDevWatcher } from "./commands/ds/dev.js";
import { CliError } from "./lib/errors.js";
import { redactSecrets } from "./lib/redact.js";

interface ParsedCliArgs {
  readonly command: string | undefined;
  readonly cwd: string;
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
    } else if (!arg.startsWith("-") && command === undefined) {
      command = arg;
    }
  }

  return { command, cwd, dryRun, check, json, silent, offline, help };
}

function printHelp(): void {
  process.stdout.write(
    [
      "Usage: satisium <command> [options]",
      "",
      "Commands (S2 Workspace Host Loader):",
      "  build       Compile design-system/*.config.ts into generated CSS/TS/JSON artifacts",
      "  dev         Watch design-system/**, local extends, and fonts with 120ms debounce",
      "",
      "Options:",
      "  --cwd <dir> Target workspace root directory",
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
    `Unknown command "${args.command}". Supported commands in S2: build, dev.`,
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
