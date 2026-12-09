import { mkdirSync, renameSync, unlinkSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import process from "node:process";

const RETRYABLE_RENAME_CODES = new Set(["EPERM", "EBUSY"]);
const MAX_RENAME_ATTEMPTS = 3;
const RETRY_DELAY_MS = 20;

let tempCounter = 0;

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

function getErrnoCode(err: unknown): string | undefined {
  if (typeof err === "object" && err !== null && "code" in err) {
    const code = (err as { code?: unknown }).code;
    return typeof code === "string" ? code : undefined;
  }
  return undefined;
}

/**
 * Cross-platform atomic file write: writes `<target>.tmp.<pid>.<n>` then renames into place
 * with a 3-attempt 20ms backoff on Windows `EPERM`/`EBUSY`.
 */
export async function atomicWriteFile(targetPath: string, content: string): Promise<void> {
  mkdirSync(dirname(targetPath), { recursive: true });
  tempCounter += 1;
  const tempPath = `${targetPath}.tmp.${process.pid}.${tempCounter}`;

  try {
    writeFileSync(tempPath, content, "utf8");

    let lastErr: unknown;
    for (let attempt = 1; attempt <= MAX_RENAME_ATTEMPTS; attempt++) {
      try {
        renameSync(tempPath, targetPath);
        return;
      } catch (err) {
        lastErr = err;
        const code = getErrnoCode(err);
        if (code && RETRYABLE_RENAME_CODES.has(code) && attempt < MAX_RENAME_ATTEMPTS) {
          await sleep(RETRY_DELAY_MS);
          continue;
        }
        throw err;
      }
    }
    throw lastErr;
  } catch (err) {
    try {
      unlinkSync(tempPath);
    } catch {
      // Ignore cleanup errors if temp file was already moved or absent
    }
    throw err;
  }
}
