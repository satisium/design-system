import { COLOR_SPEC_VERSION, CONTRACT_VERSION } from "../shared/constants.js";
import { isPlainObject, mergeConfigChain } from "../shared/merge.js";
import {
  DesignSystemError,
  type CompileResult,
  type Diagnostic,
  type VirtualFileMap,
} from "../shared/types.js";
import { createVirtualFileMap, stableJsonStringify } from "../shared/virtual-fs.js";
import { tailwindV4ColorAdapter } from "./adapters/tailwind-v4.js";
import {
  apcaContrast,
  clampOklchToSrgb,
  formatOklch,
  isInDisplayP3Gamut,
  isInSrgbGamut,
  parseOklch,
  solveHighContrastLightness,
  wcagContrastRatio,
} from "./oklch.js";
import { resolveColorPacks, type SchemeTokenMap } from "./packs.js";
import { resolveColorStandard } from "./standards/index.js";
import type {
  ColorAdapter,
  ColorAdaptersConfig,
  ColorAliasRef,
  ColorConfig,
  ColorContractSidecar,
  ColorLeafValue,
  ColorModeStrategy,
  ColorPackName,
  ColorScopeConfig,
  ColorScopeMode,
  ColorScopeSidecar,
  ColorTokenValue,
  GamutFallbackMode,
  ModeDefinition,
  PartialColorConfig,
  ResolvedColorCell,
  ResolvedColorChain,
  ResolvedColorIR,
  ResolvedTokenEntry,
  StandardContract,
} from "./types.js";

export const DEFAULT_COLOR_IGNORE_PATHS: readonly string[] = [
  "**/emails/**",
  "**/opengraph-image.*",
  "**/*.test.*",
  "design-system/**",
  "styles/color/color.generated.*",
  "src/styles/color/color.generated.*",
  "styles/surface.css",
  "src/styles/surface.css",
];

export interface CompileColorOptions {
  /** Optional extra pure adapters executed against ResolvedColorIR after built-in adapters. */
  readonly extraAdapters?: ReadonlyArray<{
    readonly adapter: ColorAdapter<unknown>;
    readonly options?: unknown;
  }>;
}

const IDENTIFIER_RE = /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/;
const UNSAFE_KEYS = new Set(["__proto__", "constructor", "prototype"]);

function compareLex(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

function assertIdentifier(value: string, kind: string, path: string): void {
  if (!IDENTIFIER_RE.test(value) || UNSAFE_KEYS.has(value)) {
    throw new DesignSystemError(
      "INVALID_IDENTIFIER",
      `Invalid ${kind} "${value}": must be kebab-case matching /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/.`,
      path,
    );
  }
}

function isAliasRef(value: unknown): value is ColorAliasRef {
  if (!isPlainObject(value)) return false;
  const keys = Object.keys(value);
  return keys.length === 1 && typeof value["alias"] === "string";
}

function mergeTokenMap(
  base: Record<string, ColorTokenValue>,
  override: Readonly<Record<string, ColorTokenValue>> | undefined,
  pathPrefix: string,
): Record<string, ColorTokenValue> {
  if (!override) return base;
  if (!isPlainObject(override)) {
    throw new DesignSystemError(
      "INVALID_TOKENS",
      `${pathPrefix} must be a plain object.`,
      pathPrefix,
    );
  }
  const out: Record<string, ColorTokenValue> = { ...base };
  for (const key of Object.keys(override).sort(compareLex)) {
    if (UNSAFE_KEYS.has(key)) {
      throw new DesignSystemError(
        "UNSAFE_KEY",
        `Unsafe key "${key}" in ${pathPrefix}.`,
        `${pathPrefix}.${key}`,
      );
    }
    const nextVal = override[key];
    if (nextVal === undefined) continue;
    const prevVal = out[key];
    if (isAliasRef(nextVal) || !prevVal || isAliasRef(prevVal)) {
      out[key] = nextVal;
      continue;
    }
    if (isPlainObject(prevVal) && isPlainObject(nextVal)) {
      const mergedModes: Record<string, ColorLeafValue> = { ...prevVal };
      for (const modeKey of Object.keys(nextVal).sort(compareLex)) {
        const modeVal = nextVal[modeKey];
        if (modeVal !== undefined) {
          mergedModes[modeKey] = modeVal;
        }
      }
      out[key] = mergedModes;
    } else {
      out[key] = nextVal;
    }
  }
  return out;
}

interface MergedRawConfig {
  preset?: string;
  standard?: ColorConfig["standard"];
  target?: ColorConfig["target"];
  scopeMode?: ColorScopeMode;
  modeStrategy?: ColorModeStrategy;
  baseScope?: string;
  packs?: readonly ColorPackName[];
  gamutFallback?: GamutFallbackMode;
  adapters: ColorAdaptersConfig;
  modes: Record<string, ModeDefinition>;
  tokens: Record<string, ColorTokenValue>;
  scopes: Record<
    string,
    {
      paths?: readonly string[];
      tokens: Record<string, ColorTokenValue>;
      exclusiveTokens: Record<string, ColorTokenValue>;
    }
  >;
  ignorePaths?: readonly string[];
}

function mergeColorChain(chain: ResolvedColorChain): MergedRawConfig {
  let preset: string | undefined;
  let standard: ColorConfig["standard"];
  let target: ColorConfig["target"];
  let scopeMode: ColorScopeMode | undefined;
  let modeStrategy: ColorModeStrategy | undefined;
  let baseScope: string | undefined;
  let packs: readonly ColorPackName[] | undefined;
  let gamutFallback: GamutFallbackMode | undefined;
  let ignorePaths: readonly string[] | undefined;

  const adapterLayers: Array<Partial<ColorAdaptersConfig>> = [];
  const modeLayers: Array<Record<string, ModeDefinition>> = [];
  let tokens: Record<string, ColorTokenValue> = {};
  const scopes: MergedRawConfig["scopes"] = {};

  for (const rawLayer of chain) {
    if (rawLayer === undefined || rawLayer === null) continue;
    if (!isPlainObject(rawLayer)) {
      throw new DesignSystemError(
        "INVALID_CONFIG_LAYER",
        "Color config layer must be a plain object.",
      );
    }
    const layer = rawLayer as PartialColorConfig;

    if (layer.preset !== undefined) preset = layer.preset;
    if (layer.standard !== undefined) standard = layer.standard;
    if (layer.target !== undefined) target = layer.target;
    if (layer.scopeMode !== undefined) scopeMode = layer.scopeMode;
    if (layer.modeStrategy !== undefined) modeStrategy = layer.modeStrategy;
    if (layer.baseScope !== undefined) baseScope = layer.baseScope;
    if (layer.packs !== undefined) packs = [...layer.packs];
    if (layer.gamutFallback !== undefined) gamutFallback = layer.gamutFallback;
    if (layer.ignorePaths !== undefined) ignorePaths = [...layer.ignorePaths];
    if (layer.adapters !== undefined) adapterLayers.push(layer.adapters);
    if (layer.modes !== undefined) modeLayers.push(layer.modes as Record<string, ModeDefinition>);
    if (layer.tokens !== undefined) {
      tokens = mergeTokenMap(tokens, layer.tokens, "tokens");
    }
    if (layer.scopes !== undefined) {
      if (!isPlainObject(layer.scopes)) {
        throw new DesignSystemError("INVALID_SCOPES", "scopes must be a plain object.", "scopes");
      }
      for (const scopeName of Object.keys(layer.scopes).sort(compareLex)) {
        if (UNSAFE_KEYS.has(scopeName)) {
          throw new DesignSystemError(
            "UNSAFE_KEY",
            `Unsafe scope key "${scopeName}".`,
            `scopes.${scopeName}`,
          );
        }
        const scopeLayer = layer.scopes[scopeName] as ColorScopeConfig | undefined;
        if (!scopeLayer) continue;
        const existing = scopes[scopeName] ?? { tokens: {}, exclusiveTokens: {} };
        scopes[scopeName] = {
          paths: scopeLayer.paths !== undefined ? [...scopeLayer.paths] : existing.paths,
          tokens: mergeTokenMap(existing.tokens, scopeLayer.tokens, `scopes.${scopeName}.tokens`),
          exclusiveTokens: mergeTokenMap(
            existing.exclusiveTokens,
            scopeLayer.exclusiveTokens,
            `scopes.${scopeName}.exclusiveTokens`,
          ),
        };
      }
    }
  }

  return {
    preset,
    standard,
    target,
    scopeMode,
    modeStrategy,
    baseScope,
    packs,
    gamutFallback,
    adapters: mergeConfigChain<Record<string, unknown>>(
      adapterLayers as ReadonlyArray<Record<string, unknown>>,
    ) as ColorAdaptersConfig,
    modes: mergeConfigChain<Record<string, unknown>>(
      modeLayers as ReadonlyArray<Record<string, unknown>>,
    ) as Record<string, ModeDefinition>,
    tokens,
    scopes,
    ignorePaths,
  };
}

function resolveModes(modes: Record<string, ModeDefinition>): {
  defaultMode: string;
  modeOrder: string[];
  modeChains: Record<string, readonly string[]>;
} {
  const names = Object.keys(modes).sort(compareLex);
  if (names.length === 0) {
    throw new DesignSystemError(
      "INVALID_COLOR_MODES",
      "At least one runtime mode must be declared in modes.",
      "modes",
    );
  }

  const defaults: string[] = [];
  for (const name of names) {
    assertIdentifier(name, "mode name", `modes.${name}`);
    if (name === "invert") {
      throw new DesignSystemError(
        "RESERVED_MODE_NAME",
        'Mode name "invert" is reserved for [data-color-mode="invert"].',
        "modes.invert",
      );
    }
    const def = modes[name]!;
    if (def.scheme !== "light" && def.scheme !== "dark") {
      throw new DesignSystemError(
        "INVALID_MODE_SCHEME",
        `Mode "${name}" must specify scheme: "light" | "dark".`,
        `modes.${name}.scheme`,
      );
    }
    if (def.default === true) {
      defaults.push(name);
    }
    if (def.extendsMode !== undefined && !(def.extendsMode in modes)) {
      throw new DesignSystemError(
        "UNKNOWN_EXTENDS_MODE",
        `Mode "${name}" extends unknown mode "${def.extendsMode}".`,
        `modes.${name}.extendsMode`,
      );
    }
    if (def.invertTo !== undefined && !(def.invertTo in modes)) {
      throw new DesignSystemError(
        "UNKNOWN_INVERT_MODE",
        `Mode "${name}" invertTo references unknown mode "${def.invertTo}".`,
        `modes.${name}.invertTo`,
      );
    }
  }

  if (defaults.length !== 1) {
    throw new DesignSystemError(
      "INVALID_COLOR_MODES",
      `Exactly one mode must set default: true (found ${defaults.length}).`,
      "modes",
    );
  }

  const defaultMode = defaults[0]!;
  const defaultScheme = modes[defaultMode]!.scheme;

  const modeChains: Record<string, readonly string[]> = {};
  for (const name of names) {
    const chain: string[] = [];
    const seen = new Set<string>();
    let cursor: string | undefined = name;
    while (cursor !== undefined) {
      if (seen.has(cursor)) {
        const cycleStart = chain.indexOf(cursor);
        const cycle = [...chain.slice(cycleStart), cursor];
        throw new DesignSystemError(
          "EXTENDS_MODE_CYCLE",
          `Circular extendsMode chain detected: ${cycle.join(" -> ")}.`,
          `modes.${name}.extendsMode`,
        );
      }
      seen.add(cursor);
      chain.push(cursor);
      cursor = modes[cursor]!.extendsMode;
    }
    modeChains[name] = chain;
  }

  const modeOrder = [...names].sort((a, b) => {
    if (a === defaultMode) return -1;
    if (b === defaultMode) return 1;
    const aSame = modes[a]!.scheme === defaultScheme ? 0 : 1;
    const bSame = modes[b]!.scheme === defaultScheme ? 0 : 1;
    if (aSame !== bSame) return aSame - bSame;
    return compareLex(a, b);
  });

  return { defaultMode, modeOrder, modeChains };
}

function lookupRawLeaf(
  tokenValue: ColorTokenValue | undefined,
  modeChain: readonly string[],
): ColorLeafValue | undefined {
  if (tokenValue === undefined) return undefined;
  if (isAliasRef(tokenValue)) return tokenValue;
  for (const modeName of modeChain) {
    const leaf = tokenValue[modeName];
    if (leaf !== undefined) return leaf;
  }
  return undefined;
}

function buildOrderedSharedTokenNames(
  allSharedNames: Iterable<string>,
  standard: StandardContract,
): string[] {
  const set = new Set(allSharedNames);
  const ordered: string[] = [];
  for (const req of standard.requiredTokens) {
    if (set.has(req)) {
      ordered.push(req);
      set.delete(req);
    }
  }
  const rest = Array.from(set).sort(compareLex);
  return [...ordered, ...rest];
}

function resolveCellTokens(
  scope: string,
  mode: string,
  modeDef: ModeDefinition,
  modeChain: readonly string[],
  sharedTokens: readonly string[],
  scopeExclusiveTokens: readonly string[],
  baseTokens: Record<string, ColorTokenValue>,
  scopeConfig: MergedRawConfig["scopes"][string] | undefined,
  packTokens: SchemeTokenMap,
): ResolvedColorCell {
  const rawByName = new Map<string, { leaf: ColorLeafValue; isExclusive: boolean }>();

  for (const tokenName of sharedTokens) {
    const scopeLeaf = lookupRawLeaf(scopeConfig?.tokens[tokenName], modeChain);
    const baseLeaf = lookupRawLeaf(baseTokens[tokenName], modeChain);
    const packLeaf = packTokens[tokenName]?.[modeDef.scheme];
    const leaf = scopeLeaf ?? baseLeaf ?? packLeaf;
    if (leaf !== undefined) {
      rawByName.set(tokenName, { leaf, isExclusive: false });
    }
  }

  for (const tokenName of scopeExclusiveTokens) {
    const leaf = lookupRawLeaf(scopeConfig?.exclusiveTokens[tokenName], modeChain);
    if (leaf === undefined) {
      throw new DesignSystemError(
        "MISSING_TOKEN_MODE_VALUE",
        `Exclusive token "${tokenName}" in scope "${scope}" has no resolved value for mode "${mode}".`,
        `scopes.${scope}.exclusiveTokens.${tokenName}`,
      );
    }
    rawByName.set(tokenName, { leaf, isExclusive: true });
  }

  const resolvedCache = new Map<string, ResolvedTokenEntry>();

  function resolveOne(tokenName: string, stack: string[]): ResolvedTokenEntry {
    const cached = resolvedCache.get(tokenName);
    if (cached) return cached;

    const raw = rawByName.get(tokenName);
    if (!raw) {
      throw new DesignSystemError(
        "MISSING_ALIAS_TARGET",
        `Token alias target "${tokenName}" does not exist in scope "${scope}", mode "${mode}".`,
        `tokens.${tokenName}`,
      );
    }

    if (isAliasRef(raw.leaf)) {
      const target = raw.leaf.alias;
      if (stack.includes(target)) {
        const cycleStart = stack.indexOf(target);
        const cycle = [...stack.slice(cycleStart), target];
        throw new DesignSystemError(
          "ALIAS_CYCLE",
          `Circular color token alias detected in (${scope}, ${mode}): ${cycle.join(" -> ")}.`,
          `tokens.${tokenName}`,
        );
      }
      if (!rawByName.has(target)) {
        throw new DesignSystemError(
          "MISSING_ALIAS_TARGET",
          `Token "${tokenName}" aliases unknown token "${target}" in (${scope}, ${mode}).`,
          `tokens.${tokenName}`,
        );
      }
      const targetEntry = resolveOne(target, [...stack, target]);
      const entry: ResolvedTokenEntry = {
        cssValue: `var(--${target})`,
        resolved: targetEntry.resolved,
        aliasOf: target,
      };
      resolvedCache.set(tokenName, entry);
      return entry;
    }

    const parsed = parseOklch(raw.leaf, `tokens.${tokenName}.${mode}`);
    const entry: ResolvedTokenEntry = {
      cssValue: formatOklch(parsed),
      resolved: parsed,
    };
    resolvedCache.set(tokenName, entry);
    return entry;
  }

  const resolvedShared: Record<string, ResolvedTokenEntry> = {};
  for (const tokenName of sharedTokens) {
    if (rawByName.has(tokenName)) {
      resolvedShared[tokenName] = resolveOne(tokenName, [tokenName]);
    }
  }

  const resolvedExclusive: Record<string, ResolvedTokenEntry> = {};
  for (const tokenName of scopeExclusiveTokens) {
    resolvedExclusive[tokenName] = resolveOne(tokenName, [tokenName]);
  }

  return {
    scope,
    mode,
    scheme: modeDef.scheme,
    tokens: resolvedShared,
    exclusiveTokens: resolvedExclusive,
  };
}

function aliasesToTarget(cell: ResolvedColorCell, tokenName: string, targetName: string): boolean {
  let current = cell.tokens[tokenName]?.aliasOf;
  const visited = new Set<string>();
  while (current !== undefined) {
    if (current === targetName) return true;
    if (visited.has(current)) return false;
    visited.add(current);
    current = cell.tokens[current]?.aliasOf;
  }
  return false;
}

function getScopeVaryingSharedTokens(
  ir: ResolvedColorIR,
  mode: string,
  varyingSharedTokens: readonly string[],
  gamutFallback: GamutFallbackMode,
): {
  readonly scopeVarying: string[];
  readonly colorSchemeVaries: boolean;
} {
  if (ir.scopeOrder.length <= 1) {
    return { scopeVarying: [], colorSchemeVaries: false };
  }

  const schemes = new Set<string>();
  for (const scope of ir.scopeOrder) {
    schemes.add(ir.cells[scope]![mode]!.scheme);
  }

  const scopeVarying: string[] = [];
  for (const tokenName of varyingSharedTokens) {
    let firstVal: string | undefined;
    let differs = false;
    for (const scope of ir.scopeOrder) {
      const entry = ir.cells[scope]![mode]!.tokens[tokenName];
      const val = entry
        ? gamutFallback === "srgb" && entry.aliasOf === undefined && !isInSrgbGamut(entry.resolved)
          ? `srgb:${formatOklch(clampOklchToSrgb(entry.resolved))}|p3:${entry.cssValue}`
          : entry.cssValue
        : "";
      if (firstVal === undefined) {
        firstVal = val;
      } else if (val !== firstVal) {
        differs = true;
        break;
      }
    }
    if (differs) {
      scopeVarying.push(tokenName);
    }
  }

  return { scopeVarying, colorSchemeVaries: schemes.size > 1 };
}

function renderCellDeclarations(
  ir: ResolvedColorIR,
  scope: string,
  mode: string,
  sharedTokensToEmit: readonly string[],
  gamutFallback: GamutFallbackMode,
  indent: string,
  includeColorScheme = true,
): string[] {
  const cell = ir.cells[scope]![mode]!;
  const lines: string[] = includeColorScheme ? [`${indent}color-scheme: ${cell.scheme};`] : [];
  const p3Overrides: string[] = [];

  for (const tokenName of sharedTokensToEmit) {
    const entry = cell.tokens[tokenName];
    if (!entry) continue;
    if (gamutFallback === "srgb" && entry.aliasOf === undefined && !isInSrgbGamut(entry.resolved)) {
      lines.push(`${indent}--${tokenName}: ${formatOklch(clampOklchToSrgb(entry.resolved))};`);
      p3Overrides.push(`${indent}  --${tokenName}: ${entry.cssValue};`);
    } else {
      lines.push(`${indent}--${tokenName}: ${entry.cssValue};`);
    }
  }

  const ownExclusives = ir.exclusiveTokensByScope[scope] ?? [];
  for (const tokenName of ownExclusives) {
    const entry = cell.exclusiveTokens[tokenName];
    if (!entry) continue;
    if (gamutFallback === "srgb" && entry.aliasOf === undefined && !isInSrgbGamut(entry.resolved)) {
      lines.push(`${indent}--${tokenName}: ${formatOklch(clampOklchToSrgb(entry.resolved))};`);
      p3Overrides.push(`${indent}  --${tokenName}: ${entry.cssValue};`);
    } else {
      lines.push(`${indent}--${tokenName}: ${entry.cssValue};`);
    }
  }

  for (const foreignScope of ir.scopeOrder) {
    if (foreignScope === scope) continue;
    for (const tokenName of ir.exclusiveTokensByScope[foreignScope] ?? []) {
      lines.push(`${indent}--${tokenName}: initial;`);
    }
  }

  if (p3Overrides.length > 0) {
    lines.push(`${indent}@supports (color: color(display-p3 1 1 1)) {`);
    lines.push(...p3Overrides);
    lines.push(`${indent}}`);
  }

  return lines;
}

function pushGroupedBaseRules(
  out: string[],
  entries: ReadonlyArray<{ selectors: readonly string[]; declarations: readonly string[] }>,
  indent: string,
): void {
  const grouped = new Map<string, { selectors: string[]; declarations: readonly string[] }>();
  for (const entry of entries) {
    if (entry.declarations.length === 0) continue;
    const key = entry.declarations.join("\n");
    const existing = grouped.get(key);
    if (existing) {
      existing.selectors.push(...entry.selectors);
    } else {
      grouped.set(key, {
        selectors: [...entry.selectors],
        declarations: entry.declarations,
      });
    }
  }
  for (const group of grouped.values()) {
    out.push(`${indent}${group.selectors.join(`,\n${indent}`)} {`);
    out.push(...group.declarations);
    out.push(`${indent}}`);
    out.push("");
  }
}

function renderManifest(ir: ResolvedColorIR): string[] {
  const modesSummary = ir.modeOrder
    .map((m) => {
      const def = ir.modes[m]!;
      return m === ir.defaultMode ? `${m} (default, ${def.scheme})` : `${m} (${def.scheme})`;
    })
    .join(", ");

  const sharedSummary =
    ir.sharedTokens.length <= 10
      ? ir.sharedTokens.join(", ")
      : `${ir.sharedTokens.slice(0, 10).join(", ")} (+${ir.sharedTokens.length - 10} more)`;

  const lines: string[] = [
    "/* ============================================================================",
    " * COLOR CONTRACT MANIFEST (Color Engine v1.6 — Do Not Edit)",
    " * Layers:    @layer color.base, color.safety (Pure W3C CSS — zero host coupling)",
    ` * Preset:    ${ir.presetName} (standard: ${ir.standardName} | emit: ${ir.scopeMode} | strategy: ${ir.modeStrategy})`,
    ` * Modes:     ${modesSummary}${ir.invertEnabled ? " + invert" : ""}`,
    ` * Scopes:    data-color-scope="${ir.scopeOrder.join(" | ")}"`,
    ` * Shared:    ${sharedSummary}`,
  ];

  const exclusiveSummaries = ir.scopeOrder
    .filter((s) => (ir.exclusiveTokensByScope[s] ?? []).length > 0)
    .map((s) => `${s}: ${(ir.exclusiveTokensByScope[s] ?? []).join(", ")}`);

  if (exclusiveSummaries.length > 0) {
    lines.push(` * Exclusive: ${exclusiveSummaries.join(" | ")}`);
  }

  lines.push(
    " * Rules:     Use semantic CSS vars / mapped utilities ONLY. Never write raw",
    " *            #hex, rgb(), hsl(), oklch(), default palettes, or dark:* overrides.",
    " * ============================================================================ */",
  );

  return lines;
}

interface SafetyTuple {
  readonly key: string;
  readonly declarations: readonly string[];
}

function computeSafetyTuple(cell: ResolvedColorCell): SafetyTuple | null {
  const bg = cell.tokens["background"]?.resolved;
  if (!bg) return null;

  const decls: string[] = [];
  const mutedFg = cell.tokens["muted-foreground"];
  if (mutedFg) {
    const boosted = solveHighContrastLightness(mutedFg.resolved, bg, cell.scheme, 7.0);
    decls.push(`--muted-foreground: ${formatOklch(boosted)};`);
  }

  const border = cell.tokens["border"];
  if (border) {
    const boostedBorder = solveHighContrastLightness(border.resolved, bg, cell.scheme, 3.0);
    const borderLiteral = formatOklch(boostedBorder);
    decls.push(`--border: ${borderLiteral};`);
    for (const tokenName of Object.keys(cell.tokens).sort(compareLex)) {
      if (tokenName !== "border" && aliasesToTarget(cell, tokenName, "border")) {
        decls.push(`--${tokenName}: ${borderLiteral};`);
      }
    }
  }

  if (decls.length === 0) return null;
  return { key: decls.join("|"), declarations: decls };
}

function groupInvertTargets(ir: ResolvedColorIR): Array<{ target: string; sources: string[] }> {
  const byTarget = new Map<string, string[]>();
  for (const mode of ir.modeOrder) {
    const target = ir.modes[mode]!.invertTo;
    if (!target) continue;
    const list = byTarget.get(target) ?? [];
    list.push(mode);
    byTarget.set(target, list);
  }
  return Array.from(byTarget.entries()).map(([target, sources]) => ({ target, sources }));
}

function pushGroupedRules(
  out: string[],
  entries: ReadonlyArray<{ selector: string; tuple: SafetyTuple }>,
  indent: string,
): void {
  const grouped = new Map<string, { selectors: string[]; declarations: readonly string[] }>();
  for (const entry of entries) {
    const existing = grouped.get(entry.tuple.key);
    if (existing) {
      existing.selectors.push(entry.selector);
    } else {
      grouped.set(entry.tuple.key, {
        selectors: [entry.selector],
        declarations: entry.tuple.declarations,
      });
    }
  }
  for (const group of grouped.values()) {
    out.push(`${indent}${group.selectors.join(`,\n${indent}`)} {`);
    for (const decl of group.declarations) {
      out.push(`${indent}  ${decl}`);
    }
    out.push(`${indent}}`);
    out.push("");
  }
}

function renderColorSafetyLayer(ir: ResolvedColorIR): string[] {
  const lines: string[] = [
    "/* 6. Per-Cell Deterministic High-Contrast Safety (Zero !important, Zero var() Cycles, Deduplicated per Tier) */",
    "@layer color.safety {",
  ];

  const hcLines: string[] = [];
  const baseScope = ir.baseScope;
  const secondaryScopes = ir.scopeOrder.filter((s) => s !== baseScope);

  if (ir.modeOrder.length === 1) {
    const onlyMode = ir.defaultMode;
    const baseTuple = computeSafetyTuple(ir.cells[baseScope]![onlyMode]!);
    const singleEntries: Array<{ selector: string; tuple: SafetyTuple }> = [];
    if (baseTuple) {
      singleEntries.push({ selector: ":root", tuple: baseTuple });
    }
    for (const scope of secondaryScopes) {
      const scopeTuple = computeSafetyTuple(ir.cells[scope]![onlyMode]!);
      if (scopeTuple && scopeTuple.key !== baseTuple?.key) {
        singleEntries.push({ selector: `[data-color-scope="${scope}"]`, tuple: scopeTuple });
      }
    }
    pushGroupedRules(hcLines, singleEntries, "    ");
  } else {
    // 6a. Root theme selectors emit BEFORE subtree override selectors
    hcLines.push("    /* 6a. Root theme selectors emit BEFORE subtree override selectors */");
    const tier6a: Array<{ selector: string; tuple: SafetyTuple }> = [];
    for (const mode of ir.modeOrder) {
      const baseTuple = computeSafetyTuple(ir.cells[baseScope]![mode]!);
      if (baseTuple) {
        const sel =
          mode === ir.defaultMode
            ? `:root,\n    :is(.${mode}, [data-theme="${mode}"])`
            : `:is(.${mode}, [data-theme="${mode}"])`;
        tier6a.push({ selector: sel, tuple: baseTuple });
      }
      for (const scope of secondaryScopes) {
        const scopeTuple = computeSafetyTuple(ir.cells[scope]![mode]!);
        if (scopeTuple && scopeTuple.key !== baseTuple?.key) {
          tier6a.push({
            selector: `:is(.${mode}, [data-theme="${mode}"]) [data-color-scope="${scope}"]`,
            tuple: scopeTuple,
          });
        }
      }
    }
    pushGroupedRules(hcLines, tier6a, "    ");

    if (ir.modeStrategy === "media" || ir.modeStrategy === "auto") {
      for (const mode of ir.modeOrder) {
        if (mode === ir.defaultMode) continue;
        const pref = ir.modes[mode]!.prefersColorScheme;
        if (!pref) continue;
        const otherClasses = ir.modeOrder
          .filter((m) => m !== mode)
          .map((m) => `.${m}`)
          .join(", ");
        const guard = `:root:where(:not(${otherClasses}, [data-theme], [data-color-mode]))`;
        const mediaEntries: Array<{ selector: string; tuple: SafetyTuple }> = [];
        const baseTuple = computeSafetyTuple(ir.cells[baseScope]![mode]!);
        if (baseTuple) {
          mediaEntries.push({ selector: guard, tuple: baseTuple });
        }
        for (const scope of secondaryScopes) {
          const scopeTuple = computeSafetyTuple(ir.cells[scope]![mode]!);
          if (scopeTuple && scopeTuple.key !== baseTuple?.key) {
            mediaEntries.push({
              selector: `${guard} [data-color-scope="${scope}"]`,
              tuple: scopeTuple,
            });
          }
        }
        if (mediaEntries.length > 0) {
          hcLines.push(`    @media (prefers-color-scheme: ${pref}) {`);
          pushGroupedRules(hcLines, mediaEntries, "      ");
          if (hcLines[hcLines.length - 1] === "") hcLines.pop();
          hcLines.push("    }", "");
        }
      }
    }

    // 6b. Subtree mode overrides ([data-color-mode="M"]) follow root theme selectors
    hcLines.push(
      '    /* 6b. Subtree mode overrides ([data-color-mode="M"]) follow root theme selectors */',
    );
    const tier6b: Array<{ selector: string; tuple: SafetyTuple }> = [];
    for (const mode of ir.modeOrder) {
      const baseTuple = computeSafetyTuple(ir.cells[baseScope]![mode]!);
      if (baseTuple) {
        tier6b.push({ selector: `[data-color-mode="${mode}"]`, tuple: baseTuple });
      }
      for (const scope of secondaryScopes) {
        const scopeTuple = computeSafetyTuple(ir.cells[scope]![mode]!);
        if (scopeTuple && scopeTuple.key !== baseTuple?.key) {
          tier6b.push({
            selector: `[data-color-mode="${mode}"] [data-color-scope="${scope}"]`,
            tuple: scopeTuple,
          });
        }
      }
    }
    pushGroupedRules(hcLines, tier6b, "    ");

    // 6c. Root-theme invert -> 6d. Subtree-override invert
    if (ir.invertEnabled) {
      hcLines.push("    /* 6c. Root-theme invert -> 6d. Subtree-override invert */");
      const invertGroups = groupInvertTargets(ir);
      const nonDefaultClasses = ir.modeOrder
        .filter((m) => m !== ir.defaultMode)
        .map((m) => `.${m}`)
        .join(", ");
      const defaultRootGuard = `:where(:root:not(${nonDefaultClasses}, [data-theme], [data-color-mode]))`;

      const tier6c: Array<{ selector: string; tuple: SafetyTuple }> = [];
      const tier6d: Array<{ selector: string; tuple: SafetyTuple }> = [];

      for (const { target, sources } of invertGroups) {
        const baseTuple = computeSafetyTuple(ir.cells[baseScope]![target]!);
        const rootSourceList = [
          ...sources.map((s) => `.${s}`),
          ...sources.map((s) => `[data-theme="${s}"]`),
        ].join(", ");
        const subtreeSourceList = sources.map((s) => `[data-color-mode="${s}"]`).join(", ");

        if (baseTuple) {
          if (sources.includes(ir.defaultMode)) {
            tier6c.push({
              selector: `${defaultRootGuard} [data-color-mode="invert"]`,
              tuple: baseTuple,
            });
          }
          tier6c.push({
            selector: `:is(${rootSourceList}) [data-color-mode="invert"]`,
            tuple: baseTuple,
          });
          tier6d.push({
            selector: `:is(${subtreeSourceList}) [data-color-mode="invert"]`,
            tuple: baseTuple,
          });
        }

        for (const scope of secondaryScopes) {
          const scopeTuple = computeSafetyTuple(ir.cells[scope]![target]!);
          if (scopeTuple && scopeTuple.key !== baseTuple?.key) {
            tier6c.push({
              selector: `:is(${rootSourceList}) [data-color-scope="${scope}"] [data-color-mode="invert"]`,
              tuple: scopeTuple,
            });
            tier6d.push({
              selector: `:is(${subtreeSourceList}) [data-color-scope="${scope}"] [data-color-mode="invert"]`,
              tuple: scopeTuple,
            });
          }
        }
      }

      pushGroupedRules(hcLines, tier6c, "    ");
      if (ir.modeStrategy === "media" || ir.modeStrategy === "auto") {
        for (const mode of ir.modeOrder) {
          if (mode === ir.defaultMode) continue;
          const pref = ir.modes[mode]!.prefersColorScheme;
          const target = ir.modes[mode]!.invertTo;
          if (!pref || !target) continue;
          const otherClasses = ir.modeOrder
            .filter((m) => m !== mode)
            .map((m) => `.${m}`)
            .join(", ");
          const guard = `:where(:root:not(${otherClasses}, [data-theme], [data-color-mode]))`;
          const mediaInvertEntries: Array<{ selector: string; tuple: SafetyTuple }> = [];
          const baseTuple = computeSafetyTuple(ir.cells[baseScope]![target]!);
          if (baseTuple) {
            mediaInvertEntries.push({
              selector: `${guard} [data-color-mode="invert"]`,
              tuple: baseTuple,
            });
          }
          for (const scope of secondaryScopes) {
            const scopeTuple = computeSafetyTuple(ir.cells[scope]![target]!);
            if (scopeTuple && scopeTuple.key !== baseTuple?.key) {
              mediaInvertEntries.push({
                selector: `${guard} [data-color-scope="${scope}"] [data-color-mode="invert"]`,
                tuple: scopeTuple,
              });
            }
          }
          if (mediaInvertEntries.length > 0) {
            hcLines.push(`    @media (prefers-color-scheme: ${pref}) {`);
            pushGroupedRules(hcLines, mediaInvertEntries, "      ");
            if (hcLines[hcLines.length - 1] === "") hcLines.pop();
            hcLines.push("    }", "");
          }
        }
      }
      pushGroupedRules(hcLines, tier6d, "    ");
    }
  }

  if (hcLines.length > 0) {
    lines.push("  @media (prefers-contrast: more) {");
    while (hcLines.length > 0 && hcLines[hcLines.length - 1] === "") {
      hcLines.pop();
    }
    lines.push(...hcLines);
    lines.push("  }");
    lines.push("");
  }

  lines.push(
    "  @media (forced-colors: active) {",
    "    :root,",
    "    [data-color-scope],",
    "    [data-color-mode] {",
    "      --border: CanvasText;",
    "      --ring: Highlight;",
    "    }",
    "  }",
    "}",
  );

  return lines;
}

function renderColorGeneratedCss(ir: ResolvedColorIR, gamutFallback: GamutFallbackMode): string {
  const invariantTokens: Array<{ name: string; cssValue: string }> = [];
  const varyingSharedTokens: string[] = [];

  for (const tokenName of ir.sharedTokens) {
    let firstCss: string | undefined;
    let isInvariant = true;
    for (const scope of ir.scopeOrder) {
      for (const mode of ir.modeOrder) {
        const entry = ir.cells[scope]![mode]!.tokens[tokenName];
        if (!entry) {
          isInvariant = false;
          break;
        }
        if (firstCss === undefined) {
          firstCss = entry.cssValue;
        } else if (entry.cssValue !== firstCss) {
          isInvariant = false;
          break;
        }
      }
      if (!isInvariant) break;
    }
    if (isInvariant && firstCss !== undefined) {
      invariantTokens.push({ name: tokenName, cssValue: firstCss });
    } else {
      varyingSharedTokens.push(tokenName);
    }
  }

  const lines: string[] = [
    ...renderManifest(ir),
    "",
    "@layer color.base, color.safety;",
    "",
    "@layer color.base {",
  ];

  // Section 0 — Dead-Variable Elimination
  if (invariantTokens.length > 0) {
    lines.push(
      "  /* 0. Dead-Variable Elimination — Invariant Tokens Identical Across All (Scope, Mode) Cells */",
    );
    lines.push("  :root {");
    for (const inv of invariantTokens) {
      lines.push(`    --${inv.name}: ${inv.cssValue};`);
    }
    lines.push("  }");
    lines.push("");
  }

  const baseScope = ir.baseScope;
  const defaultMode = ir.defaultMode;
  const secondaryScopes = ir.scopeOrder.filter((s) => s !== baseScope);

  const scopeVaryingByMode = new Map<
    string,
    { readonly scopeVarying: string[]; readonly colorSchemeVaries: boolean }
  >();
  for (const mode of ir.modeOrder) {
    scopeVaryingByMode.set(
      mode,
      getScopeVaryingSharedTokens(ir, mode, varyingSharedTokens, gamutFallback),
    );
  }

  const hasMediaStrategy =
    ir.modeOrder.length > 1 && (ir.modeStrategy === "media" || ir.modeStrategy === "auto");
  const foldDefaultBaseIntoTier3 =
    ir.modeOrder.length > 1 && !hasMediaStrategy && ir.scopeMode === "selectors";

  // Tier 1 — Base Scope + Default Mode
  if (!foldDefaultBaseIntoTier3) {
    lines.push(
      `  /* 1. Tier 1 — Base Scope ("${baseScope}") + Default Mode ("${defaultMode}") [Specificity: 0,1,0] */`,
    );
    lines.push(`  :root,\n  [data-color-scope="${baseScope}"] {`);
    lines.push(
      ...renderCellDeclarations(
        ir,
        baseScope,
        defaultMode,
        varyingSharedTokens,
        gamutFallback,
        "    ",
      ),
    );
    lines.push("  }");
  }

  // Tier 2 — Secondary Scopes + Default Mode (scope-varying delta + exclusives only)
  if (secondaryScopes.length > 0) {
    const defMeta = scopeVaryingByMode.get(defaultMode)!;
    const tier2Entries: Array<{ selectors: string[]; declarations: string[] }> = [];
    for (const scope of secondaryScopes) {
      tier2Entries.push({
        selectors: [`[data-color-scope="${scope}"]`],
        declarations: renderCellDeclarations(
          ir,
          scope,
          defaultMode,
          defMeta.scopeVarying,
          gamutFallback,
          "    ",
          defMeta.colorSchemeVaries,
        ),
      });
    }
    if (!foldDefaultBaseIntoTier3) lines.push("");
    lines.push(`  /* 2. Tier 2 — Secondary Scopes + Default Mode ("${defaultMode}") */`);
    pushGroupedBaseRules(lines, tier2Entries, "  ");
    if (lines[lines.length - 1] === "") lines.pop();
  }

  // Optional OS Media Strategy (media / auto) directly after Tier 2
  if (hasMediaStrategy) {
    for (const mode of ir.modeOrder) {
      if (mode === defaultMode) continue;
      const pref = ir.modes[mode]!.prefersColorScheme;
      if (!pref) continue;
      const otherClasses = ir.modeOrder
        .filter((m) => m !== mode)
        .map((m) => `.${m}`)
        .join(", ");
      const guard = `:root:where(:not(${otherClasses}, [data-theme], [data-color-mode]))`;
      const meta = scopeVaryingByMode.get(mode)!;
      lines.push("");
      lines.push(`  @media (prefers-color-scheme: ${pref}) {`);
      lines.push(`    ${guard},\n    ${guard} [data-color-scope="${baseScope}"] {`);
      lines.push(
        ...renderCellDeclarations(
          ir,
          baseScope,
          mode,
          varyingSharedTokens,
          gamutFallback,
          "      ",
        ),
      );
      lines.push("    }");
      for (const scope of secondaryScopes) {
        const decls = renderCellDeclarations(
          ir,
          scope,
          mode,
          meta.scopeVarying,
          gamutFallback,
          "      ",
          meta.colorSchemeVaries,
        );
        if (decls.length > 0) {
          lines.push("");
          lines.push(`    ${guard} [data-color-scope="${scope}"] {`);
          lines.push(...decls);
          lines.push("    }");
        }
      }
      lines.push("  }");
    }
  }

  // Tiers 3, 4, 5 (Omitted completely when only 1 mode is declared)
  if (ir.modeOrder.length > 1) {
    if (ir.scopeMode === "selectors") {
      // Tier 3 — Explicit Root Theme Modes on Base Scope
      lines.push("");
      lines.push(
        `  /* 3. Tier 3 — Explicit Runtime Modes on Root / Base Scope ("${baseScope}") */`,
      );
      const tier3Entries: Array<{ selectors: string[]; declarations: string[] }> = [];
      for (const mode of ir.modeOrder) {
        const rootSel = `:is(.${mode}, [data-theme="${mode}"])`;
        const sels =
          foldDefaultBaseIntoTier3 && mode === defaultMode
            ? [
                ":root",
                `[data-color-scope="${baseScope}"]`,
                rootSel,
                `${rootSel} [data-color-scope="${baseScope}"]`,
                `[data-color-scope="${baseScope}"]${rootSel}`,
              ]
            : [
                rootSel,
                `${rootSel} [data-color-scope="${baseScope}"]`,
                `[data-color-scope="${baseScope}"]${rootSel}`,
              ];
        tier3Entries.push({
          selectors: sels,
          declarations: renderCellDeclarations(
            ir,
            baseScope,
            mode,
            varyingSharedTokens,
            gamutFallback,
            "    ",
          ),
        });
      }
      pushGroupedBaseRules(lines, tier3Entries, "  ");

      // Tier 3b — Subtree Mode Overrides on Base Scope
      lines.push('  /* Tier 3b — Subtree Mode Overrides ([data-color-mode="M"]) */');
      const tier3bEntries: Array<{ selectors: string[]; declarations: string[] }> = [];
      for (const mode of ir.modeOrder) {
        const subSel = `[data-color-mode="${mode}"]`;
        tier3bEntries.push({
          selectors: [
            subSel,
            `${subSel} [data-color-scope="${baseScope}"]`,
            `[data-color-scope="${baseScope}"]${subSel}`,
          ],
          declarations: renderCellDeclarations(
            ir,
            baseScope,
            mode,
            varyingSharedTokens,
            gamutFallback,
            "    ",
          ),
        });
      }
      pushGroupedBaseRules(lines, tier3bEntries, "  ");

      // Tier 4 & 4b — Explicit Runtime Modes + Secondary Scopes (scope-varying delta + exclusives only)
      for (const scope of secondaryScopes) {
        lines.push(`  /* 4. Tier 4 — Explicit Runtime Modes + Secondary Scope ("${scope}") */`);
        const tier4Entries: Array<{ selectors: string[]; declarations: string[] }> = [];
        for (const mode of ir.modeOrder) {
          const meta = scopeVaryingByMode.get(mode)!;
          const rootSel = `:is(.${mode}, [data-theme="${mode}"])`;
          tier4Entries.push({
            selectors: [
              `${rootSel} [data-color-scope="${scope}"]`,
              `[data-color-scope="${scope}"] ${rootSel}:not([data-color-scope])`,
              `[data-color-scope="${scope}"]${rootSel}`,
            ],
            declarations: renderCellDeclarations(
              ir,
              scope,
              mode,
              meta.scopeVarying,
              gamutFallback,
              "    ",
              meta.colorSchemeVaries,
            ),
          });
        }
        pushGroupedBaseRules(lines, tier4Entries, "  ");

        lines.push(`  /* Tier 4b — Subtree Mode Overrides + Secondary Scope ("${scope}") */`);
        const tier4bEntries: Array<{ selectors: string[]; declarations: string[] }> = [];
        for (const mode of ir.modeOrder) {
          const meta = scopeVaryingByMode.get(mode)!;
          const subSel = `[data-color-mode="${mode}"]`;
          tier4bEntries.push({
            selectors: [
              `${subSel} [data-color-scope="${scope}"]`,
              `[data-color-scope="${scope}"] ${subSel}:not([data-color-scope])`,
              `[data-color-scope="${scope}"]${subSel}`,
            ],
            declarations: renderCellDeclarations(
              ir,
              scope,
              mode,
              meta.scopeVarying,
              gamutFallback,
              "    ",
              meta.colorSchemeVaries,
            ),
          });
        }
        pushGroupedBaseRules(lines, tier4bEntries, "  ");
      }

      // Tier 5 — Deterministic Subtree Inversion
      if (ir.invertEnabled) {
        lines.push(
          '  /* 5. Tier 5 — Deterministic Subtree Inversion ([data-color-mode="invert"]) */',
        );
        const invertGroups = groupInvertTargets(ir);
        const nonDefaultClasses = ir.modeOrder
          .filter((m) => m !== defaultMode)
          .map((m) => `.${m}`)
          .join(", ");
        const defaultRootGuard = `:where(:root:not(${nonDefaultClasses}, [data-theme], [data-color-mode]))`;

        // 5a + 5b: Default-root & Root-theme invert
        const tier5abEntries: Array<{ selectors: string[]; declarations: string[] }> = [];
        for (const { target, sources } of invertGroups) {
          const targetMeta = scopeVaryingByMode.get(target)!;
          const rootIs = `:is(${[
            ...sources.map((s) => `.${s}`),
            ...sources.map((s) => `[data-theme="${s}"]`),
          ].join(", ")})`;
          const hasDefault = sources.includes(defaultMode);

          const baseSelectors: string[] = [];
          if (hasDefault) {
            baseSelectors.push(
              `${defaultRootGuard} [data-color-mode="invert"]:not([data-color-scope])`,
              `${defaultRootGuard} [data-color-scope="${baseScope}"][data-color-mode="invert"]`,
            );
          }
          baseSelectors.push(
            `${rootIs} [data-color-mode="invert"]:not([data-color-scope])`,
            `${rootIs} [data-color-scope="${baseScope}"][data-color-mode="invert"]`,
          );
          tier5abEntries.push({
            selectors: baseSelectors,
            declarations: renderCellDeclarations(
              ir,
              baseScope,
              target,
              varyingSharedTokens,
              gamutFallback,
              "    ",
            ),
          });

          for (const scope of secondaryScopes) {
            const scopeSelectors: string[] = [];
            if (hasDefault) {
              scopeSelectors.push(
                `${defaultRootGuard} [data-color-scope="${scope}"] [data-color-mode="invert"]:not([data-color-scope])`,
                `${defaultRootGuard} [data-color-scope="${scope}"][data-color-mode="invert"]`,
              );
            }
            scopeSelectors.push(
              `${rootIs} [data-color-scope="${scope}"] [data-color-mode="invert"]:not([data-color-scope])`,
              `[data-color-scope="${scope}"] ${rootIs} [data-color-mode="invert"]:not([data-color-scope])`,
              `${rootIs} [data-color-scope="${scope}"][data-color-mode="invert"]`,
            );
            tier5abEntries.push({
              selectors: scopeSelectors,
              declarations: renderCellDeclarations(
                ir,
                scope,
                target,
                targetMeta.scopeVarying,
                gamutFallback,
                "    ",
                targetMeta.colorSchemeVaries,
              ),
            });
          }
        }
        pushGroupedBaseRules(lines, tier5abEntries, "  ");

        if (hasMediaStrategy) {
          for (const mode of ir.modeOrder) {
            if (mode === defaultMode) continue;
            const pref = ir.modes[mode]!.prefersColorScheme;
            const target = ir.modes[mode]!.invertTo;
            if (!pref || !target) continue;
            const targetMeta = scopeVaryingByMode.get(target)!;
            const otherClasses = ir.modeOrder
              .filter((m) => m !== mode)
              .map((m) => `.${m}`)
              .join(", ");
            const guard = `:where(:root:not(${otherClasses}, [data-theme], [data-color-mode]))`;
            lines.push(`  @media (prefers-color-scheme: ${pref}) {`);
            lines.push(
              `    ${guard} [data-color-mode="invert"]:not([data-color-scope]),\n    ${guard} [data-color-scope="${baseScope}"][data-color-mode="invert"] {`,
            );
            lines.push(
              ...renderCellDeclarations(
                ir,
                baseScope,
                target,
                varyingSharedTokens,
                gamutFallback,
                "      ",
              ),
            );
            lines.push("    }");
            for (const scope of secondaryScopes) {
              const decls = renderCellDeclarations(
                ir,
                scope,
                target,
                targetMeta.scopeVarying,
                gamutFallback,
                "      ",
                targetMeta.colorSchemeVaries,
              );
              if (decls.length > 0) {
                lines.push("");
                lines.push(
                  `    ${guard} [data-color-scope="${scope}"] [data-color-mode="invert"]:not([data-color-scope]),\n    ${guard} [data-color-scope="${scope}"][data-color-mode="invert"] {`,
                );
                lines.push(...decls);
                lines.push("    }");
              }
            }
            lines.push("  }");
            lines.push("");
          }
        }

        // 5c: Subtree-override invert ALWAYS follows Root-theme invert
        lines.push("  /* Tier 5c — Subtree-Override Invert Always Follows Root-Theme Invert */");
        const tier5cEntries: Array<{ selectors: string[]; declarations: string[] }> = [];
        for (const { target, sources } of invertGroups) {
          const targetMeta = scopeVaryingByMode.get(target)!;
          const subtreeIs = `:is(${sources.map((s) => `[data-color-mode="${s}"]`).join(", ")})`;
          tier5cEntries.push({
            selectors: [
              `${subtreeIs} [data-color-mode="invert"]:not([data-color-scope])`,
              `${subtreeIs} [data-color-scope="${baseScope}"][data-color-mode="invert"]`,
            ],
            declarations: renderCellDeclarations(
              ir,
              baseScope,
              target,
              varyingSharedTokens,
              gamutFallback,
              "    ",
            ),
          });

          for (const scope of secondaryScopes) {
            tier5cEntries.push({
              selectors: [
                `${subtreeIs} [data-color-scope="${scope}"] [data-color-mode="invert"]:not([data-color-scope])`,
                `[data-color-scope="${scope}"] ${subtreeIs} [data-color-mode="invert"]:not([data-color-scope])`,
                `${subtreeIs} [data-color-scope="${scope}"][data-color-mode="invert"]`,
              ],
              declarations: renderCellDeclarations(
                ir,
                scope,
                target,
                targetMeta.scopeVarying,
                gamutFallback,
                "    ",
                targetMeta.colorSchemeVaries,
              ),
            });
          }
        }
        pushGroupedBaseRules(lines, tier5cEntries, "  ");
      }
    } else {
      // Opt-in modern native @scope donut boundaries (scopeMode: "scope")
      lines.push("");
      lines.push('  /* Opt-In Native @scope Donut Boundaries (scopeMode: "scope") */');
      for (const mode of ir.modeOrder) {
        const meta = scopeVaryingByMode.get(mode)!;
        lines.push(
          `  @scope (:is(.${mode}, [data-theme="${mode}"], [data-color-mode="${mode}"])) to (:is([data-color-mode], [data-theme])) {`,
        );
        lines.push(`    :scope,\n    [data-color-scope="${baseScope}"] {`);
        lines.push(
          ...renderCellDeclarations(
            ir,
            baseScope,
            mode,
            varyingSharedTokens,
            gamutFallback,
            "      ",
          ),
        );
        lines.push("    }");
        for (const scope of secondaryScopes) {
          const decls = renderCellDeclarations(
            ir,
            scope,
            mode,
            meta.scopeVarying,
            gamutFallback,
            "      ",
            meta.colorSchemeVaries,
          );
          if (decls.length > 0) {
            lines.push("");
            lines.push(`    [data-color-scope="${scope}"] {`);
            lines.push(...decls);
            lines.push("    }");
          }
        }
        lines.push("  }");
        lines.push("");
      }

      if (ir.invertEnabled) {
        const invertGroups = groupInvertTargets(ir);
        for (const { target, sources } of invertGroups) {
          const targetMeta = scopeVaryingByMode.get(target)!;
          const srcIs = `:is(${[
            ...sources.map((s) => `.${s}`),
            ...sources.map((s) => `[data-theme="${s}"]`),
            ...sources.map((s) => `[data-color-mode="${s}"]`),
          ].join(", ")})`;
          lines.push(
            `  @scope (${srcIs} [data-color-mode="invert"]) to (:is([data-color-mode], [data-theme])) {`,
          );
          lines.push(`    :scope,\n    [data-color-scope="${baseScope}"] {`);
          lines.push(
            ...renderCellDeclarations(
              ir,
              baseScope,
              target,
              varyingSharedTokens,
              gamutFallback,
              "      ",
            ),
          );
          lines.push("    }");
          for (const scope of secondaryScopes) {
            const decls = renderCellDeclarations(
              ir,
              scope,
              target,
              targetMeta.scopeVarying,
              gamutFallback,
              "      ",
              targetMeta.colorSchemeVaries,
            );
            if (decls.length > 0) {
              lines.push("");
              lines.push(`    [data-color-scope="${scope}"] {`);
              lines.push(...decls);
              lines.push("    }");
            }
          }
          lines.push("  }");
          lines.push("");
        }
      }
    }
  }

  while (lines.length > 0 && lines[lines.length - 1] === "") {
    lines.pop();
  }
  lines.push("}", "", ...renderColorSafetyLayer(ir));

  return lines.join("\n");
}

function buildContractSidecar(ir: ResolvedColorIR): ColorContractSidecar {
  const scopes: Record<string, ColorScopeSidecar> = {};
  for (const scope of ir.scopeOrder) {
    scopes[scope] = {
      paths: [...(ir.scopePaths[scope] ?? [])],
      exclusiveTokens: [...(ir.exclusiveTokensByScope[scope] ?? [])],
    };
  }

  const tw = ir.adapters.tailwindV4;
  return {
    contractVersion: CONTRACT_VERSION,
    socket: "color",
    specVersion: COLOR_SPEC_VERSION,
    standard: ir.standardName,
    modes: [...ir.modeOrder],
    invertEnabled: ir.invertEnabled,
    tailwindV4Enabled: tw?.enabled === true,
    allowBlackWhiteScrims: tw?.allowBlackWhiteScrims ?? true,
    scopes,
    ignorePaths: [...ir.ignorePaths],
  };
}

/**
 * Pure, synchronous, browser-isomorphic Color Engine v1.6 compiler.
 * Accepts a pre-loaded ResolvedColorChain and emits deterministic W3C CSS,
 * color.contract.json sidecar, and any enabled adapter files.
 */
export function compileColor(
  resolvedChain: ResolvedColorChain,
  options: CompileColorOptions = {},
): CompileResult<ResolvedColorIR> {
  const merged = mergeColorChain(resolvedChain);
  const standard = resolveColorStandard(merged.standard);
  const packTokens = resolveColorPacks(merged.packs);
  const { defaultMode, modeOrder, modeChains } = resolveModes(merged.modes);

  const baseScope = merged.baseScope ?? "app";
  assertIdentifier(baseScope, "baseScope", "baseScope");

  const scopeMode: ColorScopeMode = merged.scopeMode ?? "selectors";
  const modeStrategy: ColorModeStrategy = merged.modeStrategy ?? "class";
  const gamutFallback: GamutFallbackMode = merged.gamutFallback ?? "none";

  const scopeNamesSet = new Set<string>([baseScope, ...Object.keys(merged.scopes)]);
  for (const scopeName of scopeNamesSet) {
    assertIdentifier(scopeName, "scope name", `scopes.${scopeName}`);
  }
  const scopeOrder = [
    baseScope,
    ...Array.from(scopeNamesSet)
      .filter((s) => s !== baseScope)
      .sort(compareLex),
  ];

  // Collect all shared token names across base tokens, packs, and scope overrides
  const sharedNameSet = new Set<string>([
    ...Object.keys(packTokens),
    ...Object.keys(merged.tokens),
  ]);
  for (const scopeName of scopeOrder) {
    for (const tokenName of Object.keys(merged.scopes[scopeName]?.tokens ?? {})) {
      sharedNameSet.add(tokenName);
    }
  }
  for (const tokenName of sharedNameSet) {
    assertIdentifier(tokenName, "token name", `tokens.${tokenName}`);
  }
  const sharedTokens = buildOrderedSharedTokenNames(sharedNameSet, standard);

  // Collect and validate exclusive tokens per scope (zero collisions with shared or sibling scopes)
  const exclusiveTokensByScope: Record<string, readonly string[]> = {};
  const exclusiveOwner = new Map<string, string>();
  const scopePaths: Record<string, readonly string[]> = {};

  for (const scopeName of scopeOrder) {
    const scopeCfg = merged.scopes[scopeName];
    scopePaths[scopeName] = scopeCfg?.paths ? [...scopeCfg.paths] : [];
    const exNames = Object.keys(scopeCfg?.exclusiveTokens ?? {}).sort(compareLex);
    for (const exName of exNames) {
      assertIdentifier(
        exName,
        "exclusive token name",
        `scopes.${scopeName}.exclusiveTokens.${exName}`,
      );
      if (sharedNameSet.has(exName)) {
        throw new DesignSystemError(
          "EXCLUSIVE_TOKEN_COLLISION",
          `Exclusive token "${exName}" in scope "${scopeName}" collides with a shared token of the same name.`,
          `scopes.${scopeName}.exclusiveTokens.${exName}`,
        );
      }
      const prevOwner = exclusiveOwner.get(exName);
      if (prevOwner !== undefined) {
        throw new DesignSystemError(
          "EXCLUSIVE_TOKEN_COLLISION",
          `Exclusive token "${exName}" is declared in multiple scopes ("${prevOwner}" and "${scopeName}").`,
          `scopes.${scopeName}.exclusiveTokens.${exName}`,
        );
      }
      exclusiveOwner.set(exName, scopeName);
    }
    exclusiveTokensByScope[scopeName] = exNames;
  }

  // Resolve every (Scope, Mode) cell
  const cells: Record<string, Record<string, ResolvedColorCell>> = {};
  for (const scopeName of scopeOrder) {
    const scopeCells: Record<string, ResolvedColorCell> = {};
    const scopeCfg = merged.scopes[scopeName];
    for (const modeName of modeOrder) {
      scopeCells[modeName] = resolveCellTokens(
        scopeName,
        modeName,
        merged.modes[modeName]!,
        modeChains[modeName]!,
        sharedTokens,
        exclusiveTokensByScope[scopeName]!,
        merged.tokens,
        scopeCfg,
        packTokens,
      );
    }
    cells[scopeName] = scopeCells;
  }

  // Validate required tokens from active standard across every (Scope, Mode) cell
  for (const scopeName of scopeOrder) {
    for (const modeName of modeOrder) {
      const cell = cells[scopeName]![modeName]!;
      for (const reqToken of standard.requiredTokens) {
        if (!cell.tokens[reqToken]) {
          throw new DesignSystemError(
            "MISSING_REQUIRED_TOKEN",
            `Standard "${standard.name}" requires token "${reqToken}" in scope "${scopeName}", mode "${modeName}".`,
            `tokens.${reqToken}`,
          );
        }
      }
    }
  }

  // Non-blocking perceptual diagnostics (WCAG 2.2, APCA Lc, sRGB / Display P3 gamut)
  const diagnostics: Diagnostic[] = [];
  const contrastPairs = standard.contrastPairs ?? [];

  for (const scopeName of scopeOrder) {
    for (const modeName of modeOrder) {
      const cell = cells[scopeName]![modeName]!;

      for (const [fgName, bgName, minWcag = 4.5] of contrastPairs) {
        const fg = cell.tokens[fgName];
        const bg = cell.tokens[bgName];
        if (!fg || !bg) continue;

        const ratio = wcagContrastRatio(fg.resolved, bg.resolved);
        if (ratio < minWcag) {
          diagnostics.push({
            level: "warning",
            code: "WCAG_CONTRAST_LOW",
            message: `(${scopeName}, ${modeName}) ${fgName} on ${bgName} WCAG contrast ${ratio.toFixed(2)}:1 is below ${minWcag.toFixed(1)}:1.`,
            path: `scopes.${scopeName}.modes.${modeName}.${fgName}`,
          });
        }

        const lc = Math.abs(apcaContrast(fg.resolved, bg.resolved));
        if (lc < 60) {
          diagnostics.push({
            level: "warning",
            code: "APCA_CONTRAST_LOW",
            message: `(${scopeName}, ${modeName}) ${fgName} on ${bgName} APCA |Lc| ${lc.toFixed(1)} is below 60.`,
            path: `scopes.${scopeName}.modes.${modeName}.${fgName}`,
          });
        }
      }

      const allCellEntries: Array<[string, ResolvedTokenEntry]> = [
        ...Object.entries(cell.tokens),
        ...Object.entries(cell.exclusiveTokens),
      ];
      for (const [tokenName, entry] of allCellEntries) {
        if (entry.aliasOf !== undefined) continue;
        if (!isInSrgbGamut(entry.resolved)) {
          const inP3 = isInDisplayP3Gamut(entry.resolved);
          diagnostics.push({
            level: "warning",
            code: inP3 ? "OUT_OF_SRGB_GAMUT" : "OUT_OF_P3_GAMUT",
            message: inP3
              ? `(${scopeName}, ${modeName}) token "${tokenName}" (${entry.cssValue}) exceeds sRGB gamut (Display P3).`
              : `(${scopeName}, ${modeName}) token "${tokenName}" (${entry.cssValue}) exceeds Display P3 gamut.`,
            path: `scopes.${scopeName}.modes.${modeName}.${tokenName}`,
          });
        }
      }
    }
  }

  const invertEnabled =
    modeOrder.length > 1 &&
    modeOrder.some((modeName) => merged.modes[modeName]!.invertTo !== undefined);

  const ir: ResolvedColorIR = {
    specVersion: COLOR_SPEC_VERSION,
    presetName: merged.preset ?? "custom",
    standardName: standard.name,
    scopeMode,
    modeStrategy,
    baseScope,
    defaultMode,
    modeOrder,
    modes: merged.modes,
    scopeOrder,
    scopePaths,
    sharedTokens,
    exclusiveTokensByScope,
    invertEnabled,
    cells,
    adapters: merged.adapters,
    ignorePaths: merged.ignorePaths ?? DEFAULT_COLOR_IGNORE_PATHS,
  };

  const outFiles: Record<string, string> = {
    "styles/color/color.generated.css": renderColorGeneratedCss(ir, gamutFallback),
    "styles/color/color.contract.json": stableJsonStringify(buildContractSidecar(ir)),
  };

  if (ir.adapters.tailwindV4?.enabled) {
    const twFiles = tailwindV4ColorAdapter(ir, ir.adapters.tailwindV4);
    Object.assign(outFiles, twFiles);
  }

  for (const extra of options.extraAdapters ?? []) {
    const extraFiles: VirtualFileMap = extra.adapter(ir, extra.options);
    Object.assign(outFiles, extraFiles);
  }

  return {
    files: createVirtualFileMap(outFiles),
    diagnostics,
    meta: ir,
  };
}
