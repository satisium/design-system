export type CliExitCode = 0 | 1 | 2;

/**
 * Deterministic CLI error with locked exit codes:
 * - `1`: operational / usage / I/O error
 * - `2`: contract / schema / drift / remote-security violation
 */
export class CliError extends Error {
  readonly exitCode: 1 | 2;
  readonly code: string;
  readonly path?: string;

  constructor(exitCode: 1 | 2, code: string, message: string, path?: string) {
    super(message);
    this.name = "CliError";
    this.exitCode = exitCode;
    this.code = code;
    if (path !== undefined) {
      this.path = path;
    }
  }
}
