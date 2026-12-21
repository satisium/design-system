export interface ParsedTailwindToken {
  readonly raw: string;
  readonly variants: readonly string[];
  readonly base: string;
  readonly unsignedBase: string;
}

/**
 * Splits a Tailwind utility token into variant prefixes (`dark`, `hover`, `md`, etc.)
 * and its core utility name, respecting bracket depth so `:` inside `[...]` is never split.
 */
export function parseTailwindToken(raw: string): ParsedTailwindToken {
  const parts: string[] = [];
  let bracketDepth = 0;
  let start = 0;

  for (let i = 0; i < raw.length; i++) {
    const ch = raw[i]!;
    if (ch === "[") {
      bracketDepth += 1;
    } else if (ch === "]" && bracketDepth > 0) {
      bracketDepth -= 1;
    } else if (ch === ":" && bracketDepth === 0) {
      parts.push(raw.slice(start, i));
      start = i + 1;
    }
  }
  parts.push(raw.slice(start));

  const variants = parts.slice(0, -1);
  let base = parts[parts.length - 1] ?? "";
  if (base.startsWith("!")) base = base.slice(1);
  if (base.endsWith("!")) base = base.slice(0, -1);
  const unsignedBase = base.startsWith("-") ? base.slice(1) : base;

  return { raw, variants, base, unsignedBase };
}

/** Returns true for primitive wrapper directories (e.g. `src/components/ui/`, `components/ui/`). */
export function isPrimitiveUiPath(relPath: string): boolean {
  return /(?:^|\/)components\/ui\//.test(relPath);
}

/** Returns true for standalone showcase module directories (`modules/...`). */
export function isModulesShowcasePath(relPath: string): boolean {
  return /^modules\//.test(relPath);
}

/** Returns true for explicit logo, brand-mark, or attribution files allowed to render `brand` tokens. */
export function isBrandMarkPath(relPath: string): boolean {
  return /(?:logo|brand[-_]?mark|brand[-_]?slab|attribution)/i.test(relPath);
}

/** Finds all 1-based line numbers where an exact identifier word occurs in bare code. */
export function findIdentifierLines(bareCode: string, identifier: string): number[] {
  if (!bareCode || !identifier) return [];
  const escaped = identifier.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const re = new RegExp(`\\b${escaped}\\b`, "g");
  const lines: number[] = [];
  const split = bareCode.split("\n");
  for (let i = 0; i < split.length; i++) {
    re.lastIndex = 0;
    if (re.test(split[i]!)) {
      lines.push(i + 1);
    }
  }
  return lines;
}
