import { isPlainObject } from "./merge.js";
import type { VirtualFileMap } from "./types.js";

function compareLex(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

function normalizeTextContent(content: string): string {
  const lf = content.replace(/\r\n?/g, "\n");
  return lf.replace(/\n*$/, "\n");
}

function sortJsonValue(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map((item) => sortJsonValue(item));
  }
  if (!isPlainObject(value)) {
    return value;
  }
  const sorted: Record<string, unknown> = {};
  for (const key of Object.keys(value).sort(compareLex)) {
    const val = value[key];
    if (val !== undefined) {
      sorted[key] = sortJsonValue(val);
    }
  }
  return sorted;
}

/** Creates an immutable VirtualFileMap with sorted keys and LF + single trailing newline content. */
export function createVirtualFileMap(entries: Record<string, string>): VirtualFileMap {
  const sorted: Record<string, string> = {};
  for (const key of Object.keys(entries).sort(compareLex)) {
    const content = entries[key];
    if (content !== undefined) {
      sorted[key] = normalizeTextContent(content);
    }
  }
  return Object.freeze(sorted);
}

/** Serializes JSON with recursively sorted keys, 2-space indentation, and a trailing newline. */
export function stableJsonStringify(value: unknown): string {
  return `${JSON.stringify(sortJsonValue(value), null, 2)}\n`;
}
