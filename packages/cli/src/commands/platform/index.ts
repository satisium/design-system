import { CliError } from "../../lib/errors.js";

export { runInitCommand, type InitCommandOptions, type InitCommandResult } from "./init.js";

export const PLATFORM_COMMANDS_STATUS = "init-only-s5" as const;

export const STUB_PLATFORM_COMMANDS = ["add", "adopt", "eject", "login", "logout"] as const;
export type StubPlatformCommand = (typeof STUB_PLATFORM_COMMANDS)[number];

export function isStubPlatformCommand(cmd: string): cmd is StubPlatformCommand {
  return (STUB_PLATFORM_COMMANDS as readonly string[]).includes(cmd);
}

export function runStubPlatformCommand(command: StubPlatformCommand): never {
  throw new CliError(
    1,
    "COMMAND_NOT_IMPLEMENTED",
    `Command "${command}" is reserved and not implemented yet. Available commands: init, build, dev.`,
  );
}
