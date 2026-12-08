import { DesignSystemError } from "./types.js";

const UNSAFE_KEYS = new Set(["__proto__", "constructor", "prototype"]);

function compareLex(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

function assertSafeKeys(obj: Record<string, unknown>, pathPrefix: string): string[] {
  const keys = Object.keys(obj).sort(compareLex);
  for (const key of keys) {
    if (UNSAFE_KEYS.has(key)) {
      const fullPath = pathPrefix ? `${pathPrefix}.${key}` : key;
      throw new DesignSystemError(
        "UNSAFE_KEY",
        `Refusing prototype-pollution key "${key}" in configuration.`,
        fullPath,
      );
    }
  }
  return keys;
}

/** Returns true for plain JS objects (Object.prototype or null prototype). */
export function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return false;
  }
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

function cloneValue(value: unknown, pathPrefix: string): unknown {
  if (Array.isArray(value)) {
    return value.map((item, idx) => cloneValue(item, `${pathPrefix}[${idx}]`));
  }
  if (!isPlainObject(value)) {
    return value;
  }
  const keys = assertSafeKeys(value, pathPrefix);
  const out: Record<string, unknown> = {};
  for (const key of keys) {
    const nextVal = value[key];
    if (nextVal !== undefined) {
      const nextPath = pathPrefix ? `${pathPrefix}.${key}` : key;
      out[key] = cloneValue(nextVal, nextPath);
    }
  }
  return out;
}

function mergeTwoObjects(
  base: Record<string, unknown>,
  override: Record<string, unknown>,
  pathPrefix: string,
): Record<string, unknown> {
  const baseKeys = assertSafeKeys(base, pathPrefix);
  const overrideKeys = assertSafeKeys(override, pathPrefix);
  const allKeys = Array.from(new Set([...baseKeys, ...overrideKeys])).sort(compareLex);

  const result: Record<string, unknown> = {};
  for (const key of allKeys) {
    const nextPath = pathPrefix ? `${pathPrefix}.${key}` : key;
    const baseVal = base[key];
    const overrideVal = override[key];

    if (overrideVal === undefined) {
      if (baseVal !== undefined) {
        result[key] = cloneValue(baseVal, nextPath);
      }
      continue;
    }

    if (isPlainObject(baseVal) && isPlainObject(overrideVal)) {
      result[key] = mergeTwoObjects(baseVal, overrideVal, nextPath);
      continue;
    }

    result[key] = cloneValue(overrideVal, nextPath);
  }

  return result;
}

/**
 * Deterministic multi-pass deep merge (`preset -> extends... -> local`).
 * Later passes win per leaf key, `undefined` preserves earlier values,
 * arrays replace cleanly, and object keys are sorted lexicographically.
 */
export function mergeConfigChain<T extends Record<string, unknown>>(
  chain: ReadonlyArray<Partial<T> | undefined | null>,
): T {
  let acc: Record<string, unknown> = {};
  for (const layer of chain) {
    if (layer === undefined || layer === null) {
      continue;
    }
    if (!isPlainObject(layer)) {
      throw new DesignSystemError(
        "INVALID_CONFIG_LAYER",
        "Each configuration layer in mergeConfigChain must be a plain object.",
      );
    }
    acc = mergeTwoObjects(acc, layer, "");
  }
  return acc as T;
}

/** Pass 4 helper: resolves a single `scopes.<name>` override over a Pass 1-3 base. */
export function resolveScopedConfig<TBase extends Record<string, unknown>>(
  base: TBase,
  scopeOverride: Partial<TBase> | undefined,
): TBase {
  return mergeConfigChain<TBase>([base, scopeOverride]);
}
