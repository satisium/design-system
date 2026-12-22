import process from "node:process";
import { ContractVersionMismatchError } from "./contracts.js";
import { runChecker } from "./runner.js";
import { DEFAULT_CHECKER_PROFILE, type CheckerProfile } from "./types.js";

function parseProfileValue(raw: string): CheckerProfile {
  if (raw === "correctness" || raw === "taste") {
    return raw;
  }
  throw new Error(`Invalid --profile "${raw}". Expected "correctness" or "taste".`);
}

function parseArgs(argv: readonly string[]): {
  cwd: string;
  changed: boolean;
  staged: boolean;
  warn: boolean;
  json: boolean;
  help: boolean;
  profile: CheckerProfile;
} {
  let cwd = process.cwd();
  let changed = false;
  let staged = false;
  let warn = false;
  let json = false;
  let help = false;
  let profile: CheckerProfile = DEFAULT_CHECKER_PROFILE;

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]!;
    if (arg === "--changed") {
      changed = true;
    } else if (arg === "--staged") {
      staged = true;
    } else if (arg === "--warn") {
      warn = true;
    } else if (arg === "--json") {
      json = true;
    } else if (arg === "--help" || arg === "-h") {
      help = true;
    } else if (arg === "--profile" && argv[i + 1]) {
      profile = parseProfileValue(argv[i + 1]!);
      i += 1;
    } else if (arg.startsWith("--profile=")) {
      profile = parseProfileValue(arg.slice("--profile=".length));
    } else if (arg === "--cwd" && argv[i + 1]) {
      cwd = argv[i + 1]!;
      i += 1;
    } else if (arg.startsWith("--cwd=")) {
      cwd = arg.slice("--cwd=".length);
    } else if (!arg.startsWith("-")) {
      cwd = arg;
    }
  }

  return { cwd, changed, staged, warn, json, help, profile };
}

function main(): void {
  try {
    const args = parseArgs(process.argv.slice(2));
    if (args.help) {
      process.stdout.write(
        [
          "Usage: node scripts/check-design-contract.mjs [options] [dir]",
          "",
          "Options:",
          "  --profile <mode>  Rule profile: correctness (default) or taste",
          "  --changed         Check only git-modified and untracked files",
          "  --staged          Check only git-staged files",
          "  --warn            Report violations as warnings and exit 0",
          "  --json            Emit machine-readable JSON output",
          "  --cwd <dir>       Target workspace root directory",
          "",
        ].join("\n"),
      );
      process.exit(0);
    }

    const result = runChecker({
      cwd: args.cwd,
      changed: args.changed,
      staged: args.staged,
      warn: args.warn,
      profile: args.profile,
    });

    if (args.json) {
      process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
      process.exit(result.exitCode);
    }

    for (const v of result.violations) {
      process.stderr.write(
        `${v.filePath}:${v.line}:${v.column} [${v.severity}] (${v.rule}) ${v.message}\n`,
      );
    }

    if (result.violations.length === 0) {
      process.stdout.write(
        `Design contract OK: 0 violations across ${result.filesChecked} file(s) in ${result.elapsedMs}ms (mode: ${result.mode}, profile: ${result.profile}).\n`,
      );
    } else {
      const label = args.warn ? "warning" : "violation";
      const stream = args.warn ? process.stdout : process.stderr;
      stream.write(
        `Design contract: ${result.violations.length} ${label}(s) across ${result.filesChecked} file(s) in ${result.elapsedMs}ms (mode: ${result.mode}, profile: ${result.profile}).\n`,
      );
    }

    process.exit(result.exitCode);
  } catch (err) {
    if (err instanceof ContractVersionMismatchError) {
      process.stderr.write(`${err.message}\n`);
      process.exit(err.exitCode);
    }
    const message = err instanceof Error ? err.message : String(err);
    process.stderr.write(`Design contract checker error: ${message}\n`);
    process.exit(1);
  }
}

main();
