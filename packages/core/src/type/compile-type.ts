import { CONTRACT_VERSION, TYPE_SPEC_VERSION } from "../shared/constants.js";
import { isPlainObject } from "../shared/merge.js";
import {
  DesignSystemError,
  type CompileResult,
  type Diagnostic,
  type VirtualFileMap,
} from "../shared/types.js";
import { createVirtualFileMap, stableJsonStringify } from "../shared/virtual-fs.js";
import { tailwindV4TypeAdapter } from "./adapters/tailwind-v4.js";
import { compileTypeSize, DEFAULT_FLUID_RANGE_PX } from "./fluid.js";
import {
  computeCalibratedFallback,
  formatMetricPercent,
  inferFallbackBase,
  parseFontMetrics,
} from "./sfnt.js";
import type {
  CalibratedFallbackMetrics,
  ExternalFontSlot,
  FontSlotConfig,
  HostVarFontSlot,
  ParsedFontMetrics,
  PartialTypeConfig,
  ResolvedFontFaceIR,
  ResolvedTypeChain,
  ResolvedTypeIR,
  SelfHostedFontSlot,
  TailwindV4TypeAdapterOptions,
  TypeAdapter,
  TypeAdaptersConfig,
  TypeByolLicense,
  TypeConfig,
  TypeContractSidecar,
  TypePreloadEntry,
  TypeRoleStyleConfig,
  TypeScopeConfig,
  TypeScopeMode,
  TypeScopeSidecar,
  TypeTagStyleConfig,
  Woff2Decompressor,
} from "./types.js";

export const TIER1_REQUIRED_FONT_SLOTS = ["sans", "mono"] as const;

export const TIER1_UI_TAGS = [
  "h1",
  "h2",
  "h3",
  "h4",
  "h5",
  "h6",
  "p",
  "small",
  "code",
  "input",
] as const;

export const COMPACT_APP_MICRO_SCALE_ROLES = [
  "title-sm",
  "body-sm",
  "body-xs",
  "mono-sm",
  "label",
  "caption",
  "eyebrow",
] as const;

export const DEFAULT_TYPE_QUARANTINE: readonly string[] = [".typeset"];

export const DEFAULT_TYPE_IGNORE_PATHS: readonly string[] = [
  "**/emails/**",
  "**/opengraph-image.*",
  "**/*.test.*",
  "design-system/**",
  "styles/type/type.generated.*",
  "src/styles/type/type.generated.*",
  "styles/typeset.css",
  "src/styles/typeset.css",
];

const NON_LATIN_LANG_CODES = [
  "ar",
  "fa",
  "he",
  "hi",
  "bn",
  "ta",
  "te",
  "kn",
  "ml",
  "th",
  "ja",
  "zh",
  "ko",
] as const;
const NON_LATIN_LANG_SELECTORS = NON_LATIN_LANG_CODES.map((code) => `:lang(${code})`).join(", ");
const NON_LATIN_LANG_WHERE = `:where(${NON_LATIN_LANG_SELECTORS})`;
const NON_LATIN_LANG_IS = `:is(${NON_LATIN_LANG_SELECTORS})`;
const BLOCK_MARGIN_RESET_TAGS = new Set(["h1", "h2", "h3", "h4", "h5", "h6", "p"]);

const KEBAB_ID_RE = /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/;
const ROLE_ID_RE = /^[a-z][a-zA-Z0-9-]*$/;
const TAG_ID_RE = /^[a-z][a-z0-9]*$/;
const UNSAFE_SELECTOR_RE = /[{};\r\n]/;
const UNSAFE_KEYS = new Set(["__proto__", "constructor", "prototype"]);

export type FontBufferSource =
  ReadonlyMap<string, Uint8Array> | Readonly<Record<string, Uint8Array>>;

export interface CompileTypeOptions {
  /** Optional extra pure adapters executed against ResolvedTypeIR after built-in adapters. */
  readonly extraAdapters?: ReadonlyArray<{
    readonly adapter: TypeAdapter<unknown>;
    readonly options?: unknown;
  }>;
}

function compareLex(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

function assertSafeKey(key: string, path: string): void {
  if (UNSAFE_KEYS.has(key)) {
    throw new DesignSystemError(
      "UNSAFE_KEY",
      `Refusing prototype-pollution key "${key}" in typography configuration.`,
      path,
    );
  }
}

function assertKebabId(value: string, kind: string, path: string): void {
  if (!KEBAB_ID_RE.test(value) || UNSAFE_KEYS.has(value)) {
    throw new DesignSystemError(
      "INVALID_IDENTIFIER",
      `Invalid ${kind} "${value}": must be kebab-case matching /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/.`,
      path,
    );
  }
}

function assertRoleId(value: string, path: string): void {
  if (!ROLE_ID_RE.test(value) || UNSAFE_KEYS.has(value)) {
    throw new DesignSystemError(
      "INVALID_IDENTIFIER",
      `Invalid role name "${value}": must match /^[a-z][a-zA-Z0-9-]*$/.`,
      path,
    );
  }
}

function assertTagId(value: string, path: string): void {
  if (!TAG_ID_RE.test(value) || UNSAFE_KEYS.has(value)) {
    throw new DesignSystemError(
      "INVALID_IDENTIFIER",
      `Invalid tag name "${value}": must match /^[a-z][a-z0-9]*$/.`,
      path,
    );
  }
}

function isSelfHostedSlot(slot: FontSlotConfig): slot is SelfHostedFontSlot {
  return "files" in slot && Array.isArray(slot.files);
}

function isHostVarSlot(slot: FontSlotConfig): slot is HostVarFontSlot {
  return "hostVar" in slot && typeof slot.hostVar === "string";
}

function isExternalSlot(slot: FontSlotConfig): slot is ExternalFontSlot {
  return "external" in slot && slot.external === true;
}

function slotProvisioningKind(slot: FontSlotConfig): "self-hosted" | "host-var" | "external" {
  if (isSelfHostedSlot(slot)) return "self-hosted";
  if (isHostVarSlot(slot)) return "host-var";
  if (isExternalSlot(slot)) return "external";
  throw new DesignSystemError(
    "INVALID_FONT_SLOT",
    "Font slot must specify files (Mode A), hostVar (Mode B), or external: true (Mode C).",
    "fonts",
  );
}

function mergeStyleObject<T extends object>(
  base: T | undefined,
  override: Partial<T> | undefined,
  pathPrefix: string,
): T {
  const out: Record<string, unknown> = base ? { ...(base as Record<string, unknown>) } : {};
  if (override) {
    for (const key of Object.keys(override).sort(compareLex)) {
      assertSafeKey(key, `${pathPrefix}.${key}`);
      const val = (override as Record<string, unknown>)[key];
      if (val !== undefined) {
        out[key] = val;
      }
    }
  }
  return out as T;
}

interface MergedRawTypeConfig {
  preset?: string;
  target?: TypeConfig["target"];
  scopeMode?: TypeScopeMode;
  baseScope?: string;
  quarantine?: readonly string[];
  fluidRangePx?: readonly [number, number];
  leadingMinNonLatin?: number;
  adapters: TypeAdaptersConfig;
  fonts: Record<string, FontSlotConfig>;
  tags: Record<string, TypeTagStyleConfig>;
  roles: Record<string, TypeRoleStyleConfig>;
  scopes: Record<
    string,
    {
      paths?: readonly string[];
      tags: Record<string, Partial<TypeTagStyleConfig>>;
      roles: Record<string, Partial<TypeRoleStyleConfig>>;
      exclusiveRoles: Record<string, TypeRoleStyleConfig>;
    }
  >;
  byolLicense?: TypeByolLicense;
  ignorePaths?: readonly string[];
}

function mergeTypeChain(chain: ResolvedTypeChain): MergedRawTypeConfig {
  let preset: string | undefined;
  let target: TypeConfig["target"];
  let scopeMode: TypeScopeMode | undefined;
  let baseScope: string | undefined;
  let quarantine: readonly string[] | undefined;
  let fluidRangePx: readonly [number, number] | undefined;
  let leadingMinNonLatin: number | undefined;
  let adapters: TypeAdaptersConfig = {};
  let byolLicense: TypeByolLicense | undefined;
  let ignorePaths: readonly string[] | undefined;

  const fonts: Record<string, FontSlotConfig> = {};
  const tags: Record<string, TypeTagStyleConfig> = {};
  const roles: Record<string, TypeRoleStyleConfig> = {};
  const scopes: MergedRawTypeConfig["scopes"] = {};

  for (const rawLayer of chain) {
    if (rawLayer === undefined || rawLayer === null) continue;
    if (!isPlainObject(rawLayer)) {
      throw new DesignSystemError(
        "INVALID_CONFIG_LAYER",
        "Typography config layer must be a plain object.",
      );
    }
    const layer = rawLayer as PartialTypeConfig;

    if (layer.preset !== undefined) preset = layer.preset;
    if (layer.target !== undefined) target = layer.target;
    if (layer.scopeMode !== undefined) scopeMode = layer.scopeMode;
    if (layer.baseScope !== undefined) baseScope = layer.baseScope;
    if (layer.quarantine !== undefined) quarantine = [...layer.quarantine];
    if (layer.fluidRangePx !== undefined) {
      fluidRangePx = [layer.fluidRangePx[0], layer.fluidRangePx[1]];
    }
    if (layer.leadingMinNonLatin !== undefined) leadingMinNonLatin = layer.leadingMinNonLatin;
    if (layer.byolLicense !== undefined) byolLicense = layer.byolLicense;
    if (layer.ignorePaths !== undefined) ignorePaths = [...layer.ignorePaths];
    if (layer.adapters !== undefined) {
      adapters = { ...adapters, ...layer.adapters };
    }

    if (layer.fonts !== undefined) {
      if (!isPlainObject(layer.fonts)) {
        throw new DesignSystemError("INVALID_FONTS", "fonts must be a plain object.", "fonts");
      }
      for (const slotName of Object.keys(layer.fonts).sort(compareLex)) {
        assertSafeKey(slotName, `fonts.${slotName}`);
        const nextSlot = layer.fonts[slotName];
        if (!nextSlot) continue;
        const prevSlot = fonts[slotName];
        if (!prevSlot || slotProvisioningKind(prevSlot) !== slotProvisioningKind(nextSlot)) {
          fonts[slotName] = { ...nextSlot };
        } else {
          fonts[slotName] = { ...prevSlot, ...nextSlot } as FontSlotConfig;
        }
      }
    }

    if (layer.tags !== undefined) {
      if (!isPlainObject(layer.tags)) {
        throw new DesignSystemError("INVALID_TAGS", "tags must be a plain object.", "tags");
      }
      for (const tagName of Object.keys(layer.tags).sort(compareLex)) {
        assertSafeKey(tagName, `tags.${tagName}`);
        const nextTag = layer.tags[tagName];
        if (!nextTag) continue;
        tags[tagName] = mergeStyleObject(tags[tagName], nextTag, `tags.${tagName}`);
      }
    }

    if (layer.roles !== undefined) {
      if (!isPlainObject(layer.roles)) {
        throw new DesignSystemError("INVALID_ROLES", "roles must be a plain object.", "roles");
      }
      for (const roleName of Object.keys(layer.roles).sort(compareLex)) {
        assertSafeKey(roleName, `roles.${roleName}`);
        const nextRole = layer.roles[roleName];
        if (!nextRole) continue;
        roles[roleName] = mergeStyleObject(roles[roleName], nextRole, `roles.${roleName}`);
      }
    }

    if (layer.scopes !== undefined) {
      if (!isPlainObject(layer.scopes)) {
        throw new DesignSystemError("INVALID_SCOPES", "scopes must be a plain object.", "scopes");
      }
      for (const scopeName of Object.keys(layer.scopes).sort(compareLex)) {
        assertSafeKey(scopeName, `scopes.${scopeName}`);
        const scopeLayer = layer.scopes[scopeName] as TypeScopeConfig | undefined;
        if (!scopeLayer) continue;
        const existing = scopes[scopeName] ?? { tags: {}, roles: {}, exclusiveRoles: {} };

        const mergedScopeTags = { ...existing.tags };
        if (scopeLayer.tags) {
          for (const tagName of Object.keys(scopeLayer.tags).sort(compareLex)) {
            assertSafeKey(tagName, `scopes.${scopeName}.tags.${tagName}`);
            const nextTag = scopeLayer.tags[tagName];
            if (!nextTag) continue;
            mergedScopeTags[tagName] = mergeStyleObject(
              mergedScopeTags[tagName],
              nextTag,
              `scopes.${scopeName}.tags.${tagName}`,
            );
          }
        }

        const mergedScopeRoles = { ...existing.roles };
        if (scopeLayer.roles) {
          for (const roleName of Object.keys(scopeLayer.roles).sort(compareLex)) {
            assertSafeKey(roleName, `scopes.${scopeName}.roles.${roleName}`);
            const nextRole = scopeLayer.roles[roleName];
            if (!nextRole) continue;
            mergedScopeRoles[roleName] = mergeStyleObject(
              mergedScopeRoles[roleName],
              nextRole,
              `scopes.${scopeName}.roles.${roleName}`,
            );
          }
        }

        const mergedExclusives = { ...existing.exclusiveRoles };
        if (scopeLayer.exclusiveRoles) {
          for (const roleName of Object.keys(scopeLayer.exclusiveRoles).sort(compareLex)) {
            assertSafeKey(roleName, `scopes.${scopeName}.exclusiveRoles.${roleName}`);
            const nextRole = scopeLayer.exclusiveRoles[roleName];
            if (!nextRole) continue;
            mergedExclusives[roleName] = mergeStyleObject(
              mergedExclusives[roleName],
              nextRole,
              `scopes.${scopeName}.exclusiveRoles.${roleName}`,
            );
          }
        }

        scopes[scopeName] = {
          paths: scopeLayer.paths !== undefined ? [...scopeLayer.paths] : existing.paths,
          tags: mergedScopeTags,
          roles: mergedScopeRoles,
          exclusiveRoles: mergedExclusives,
        };
      }
    }
  }

  return {
    preset,
    target,
    scopeMode,
    baseScope,
    quarantine,
    fluidRangePx,
    leadingMinNonLatin,
    adapters,
    fonts,
    tags,
    roles,
    scopes,
    byolLicense,
    ignorePaths,
  };
}

function getFontBuffer(
  source: FontBufferSource | undefined,
  key: string,
  resolvedHref: string,
): Uint8Array | undefined {
  if (!source) return undefined;
  if (source instanceof Map) {
    return source.get(key) ?? source.get(resolvedHref);
  }
  const rec = source as Readonly<Record<string, Uint8Array>>;
  return rec[key] ?? rec[resolvedHref];
}

function joinFontUrl(baseUrl: string | undefined, src: string): string {
  if (!baseUrl || /^https?:\/\//i.test(src)) {
    return src;
  }
  const cleanBase = baseUrl.replace(/\/+$/, "");
  const cleanSrc = src.replace(/^\/+/, "");
  return `${cleanBase}/${cleanSrc}`;
}

function formatLeading(value: number): string {
  const fixed = value.toFixed(4).replace(/\.?0+$/, "");
  return fixed.includes(".") ? fixed : `${fixed}.0`;
}

function resolveTailwindOption(
  raw: boolean | TailwindV4TypeAdapterOptions | undefined,
): TailwindV4TypeAdapterOptions {
  if (typeof raw === "boolean") {
    return { enabled: raw };
  }
  if (raw && typeof raw === "object") {
    return { enabled: raw.enabled === true };
  }
  return { enabled: false };
}

interface ResolvedTagValues {
  readonly font: string;
  readonly size: string;
  readonly leading: string;
  readonly weight?: string;
  readonly style?: string;
  readonly tracking?: string;
  readonly transform?: string;
  readonly wrap?: string;
  readonly trim: boolean;
  readonly iosZoomSafe: boolean;
}

interface ResolvedRoleValues {
  readonly font: string;
  readonly size: string;
  readonly leading: string;
  readonly weight: string;
  readonly style: string;
  readonly stretch: string;
  readonly opticalSizing: string;
  readonly numeric: string;
  readonly features: string;
  readonly tracking: string;
  readonly transform: string;
  readonly decoration: string;
  readonly wrap: string;
  readonly trim: boolean;
}

const ROLE_REVERT_PROPERTIES = [
  "--_type-leading",
  "font-family",
  "font-size",
  "font-weight",
  "font-style",
  "font-stretch",
  "font-optical-sizing",
  "font-variant-numeric",
  "font-feature-settings",
  "line-height",
  "letter-spacing",
  "text-transform",
  "text-decoration",
  "text-wrap",
  "text-box-trim",
  "text-box-edge",
  "margin-block",
] as const;

const DEFAULT_ROLE_RESET = {
  weight: "400",
  style: "normal",
  stretch: "normal",
  opticalSizing: "auto",
  numeric: "normal",
  features: "normal",
  tracking: "normal",
  transform: "none",
  decoration: "none",
  wrap: "wrap",
  trim: false,
} as const;

function renderRoleBaselineDeclarations(indent: string): string[] {
  return [
    `${indent}font-weight: ${DEFAULT_ROLE_RESET.weight};`,
    `${indent}font-style: ${DEFAULT_ROLE_RESET.style};`,
    `${indent}font-stretch: ${DEFAULT_ROLE_RESET.stretch};`,
    `${indent}font-optical-sizing: ${DEFAULT_ROLE_RESET.opticalSizing};`,
    `${indent}font-variant-numeric: ${DEFAULT_ROLE_RESET.numeric};`,
    `${indent}font-feature-settings: ${DEFAULT_ROLE_RESET.features};`,
    `${indent}line-height: var(--_type-leading);`,
    `${indent}letter-spacing: ${DEFAULT_ROLE_RESET.tracking};`,
    `${indent}text-transform: ${DEFAULT_ROLE_RESET.transform};`,
    `${indent}text-decoration: ${DEFAULT_ROLE_RESET.decoration};`,
    `${indent}text-wrap: ${DEFAULT_ROLE_RESET.wrap};`,
    `${indent}text-box-trim: none;`,
    `${indent}text-box-edge: auto;`,
    `${indent}margin-block: 0;`,
  ];
}

function renderRoleDeltaDeclarations(
  role: ResolvedRoleValues,
  indent: string,
  base: ResolvedRoleValues | typeof DEFAULT_ROLE_RESET = DEFAULT_ROLE_RESET,
): string[] {
  const decls: string[] = [
    `${indent}--_type-leading: ${role.leading};`,
    `${indent}font-family: var(--type-font-${role.font});`,
    `${indent}font-size: ${role.size};`,
  ];
  if (role.weight !== base.weight) decls.push(`${indent}font-weight: ${role.weight};`);
  if (role.style !== base.style) decls.push(`${indent}font-style: ${role.style};`);
  if (role.stretch !== base.stretch) decls.push(`${indent}font-stretch: ${role.stretch};`);
  if (role.opticalSizing !== base.opticalSizing) {
    decls.push(`${indent}font-optical-sizing: ${role.opticalSizing};`);
  }
  if (role.numeric !== base.numeric) decls.push(`${indent}font-variant-numeric: ${role.numeric};`);
  if (role.features !== base.features) {
    decls.push(`${indent}font-feature-settings: ${role.features};`);
  }
  if (role.tracking !== base.tracking) decls.push(`${indent}letter-spacing: ${role.tracking};`);
  if (role.transform !== base.transform) decls.push(`${indent}text-transform: ${role.transform};`);
  if (role.decoration !== base.decoration) {
    decls.push(`${indent}text-decoration: ${role.decoration};`);
  }
  if (role.wrap !== base.wrap) decls.push(`${indent}text-wrap: ${role.wrap};`);
  if (role.trim !== base.trim) {
    decls.push(`${indent}text-box-trim: ${role.trim ? "trim-both" : "none"};`);
    decls.push(`${indent}text-box-edge: ${role.trim ? "cap alphabetic" : "auto"};`);
  }
  return decls;
}

function renderAtomicRoleDeclarations(role: ResolvedRoleValues, indent: string): string[] {
  return [
    `${indent}--_type-leading: ${role.leading};`,
    `${indent}font-family: var(--type-font-${role.font});`,
    `${indent}font-size: ${role.size};`,
    `${indent}font-weight: ${role.weight};`,
    `${indent}font-style: ${role.style};`,
    `${indent}font-stretch: ${role.stretch};`,
    `${indent}font-optical-sizing: ${role.opticalSizing};`,
    `${indent}font-variant-numeric: ${role.numeric};`,
    `${indent}font-feature-settings: ${role.features};`,
    `${indent}line-height: var(--_type-leading);`,
    `${indent}letter-spacing: ${role.tracking};`,
    `${indent}text-transform: ${role.transform};`,
    `${indent}text-decoration: ${role.decoration};`,
    `${indent}text-wrap: ${role.wrap};`,
    `${indent}text-box-trim: ${role.trim ? "trim-both" : "none"};`,
    `${indent}text-box-edge: ${role.trim ? "cap alphabetic" : "auto"};`,
    `${indent}margin-block: 0;`,
  ];
}

function renderRevertRoleDeclarations(indent: string): string[] {
  return ROLE_REVERT_PROPERTIES.map((prop) => `${indent}${prop}: revert-layer;`);
}

function renderManifest(ir: ResolvedTypeIR): string[] {
  const fontsSummary = ir.fontSlotOrder.map((s) => ir.fontDescriptions[s] ?? s).join(", ");
  const sharedSummary =
    ir.sharedRoleOrder.length <= 10
      ? ir.sharedRoleOrder.join(", ")
      : `${ir.sharedRoleOrder.slice(0, 10).join(", ")} (+${ir.sharedRoleOrder.length - 10} more)`;

  const lines: string[] = [
    "/* ============================================================================",
    " * UI TYPOGRAPHY CONTRACT MANIFEST (Type Engine v1.9 — Do Not Edit)",
    " * Layers:    @layer type.base, type.role, type.safety (Pure W3C CSS — zero host coupling)",
    ` * Preset:    ${ir.presetName} (emit: ${ir.scopeMode} | prose quarantine: ${ir.quarantine.join(", ")})`,
    ` * Fonts:     ${fontsSummary}`,
    " * UI Tags:   h1-h6, p, small, code, input/select/textarea (prose handled by .typeset)",
    ` * Shared Roles: ${sharedSummary}`,
  ];

  const exclusiveSummaries = ir.scopeOrder
    .filter((s) => (ir.exclusiveRolesByScope[s] ?? []).length > 0)
    .map((s) => `${s}: ${(ir.exclusiveRolesByScope[s] ?? []).join(", ")}`);
  if (exclusiveSummaries.length > 0) {
    lines.push(` * Exclusive: ${exclusiveSummaries.join(" | ")}`);
  }

  lines.push(
    ` * Scopes:    data-type-scope="${ir.scopeOrder.join(" | ")}"`,
    " * Controls:  data-type-container | data-type-ugc | data-type-ignore | data-type-resume | data-type-truncate",
    " * Rules:     Use semantic UI tags or data-type-role. Wrap Markdown prose in .typeset.",
    " *            Never write raw font-size/line-height/letter-spacing or text-xs..9xl, leading-*, or tracking-*.",
    " * ============================================================================ */",
  );

  return lines;
}

function buildContractSidecar(ir: ResolvedTypeIR): TypeContractSidecar {
  const scopes: Record<string, TypeScopeSidecar> = {};
  for (const scope of ir.scopeOrder) {
    scopes[scope] = {
      paths: [...(ir.scopePaths[scope] ?? [])],
      exclusiveRoles: [...(ir.exclusiveRolesByScope[scope] ?? [])],
    };
  }
  return {
    contractVersion: CONTRACT_VERSION,
    socket: "type",
    specVersion: TYPE_SPEC_VERSION,
    quarantine: [...ir.quarantine],
    tailwindV4Enabled: ir.tailwindV4Enabled,
    sharedRoles: [...ir.sharedRoleOrder],
    scopes,
    ...(ir.byolLicense ? { byolLicense: ir.byolLicense } : {}),
    ignorePaths: [...ir.ignorePaths],
  };
}

function validateByolLicense(raw: TypeByolLicense | undefined): TypeByolLicense | undefined {
  if (raw === undefined) return undefined;
  if (!isPlainObject(raw)) {
    throw new DesignSystemError(
      "INVALID_BYOL_LICENSE",
      "byolLicense must be a plain object with family, provider, and licenseRequired: true.",
      "byolLicense",
    );
  }
  const { family, provider, licenseRequired, notes } = raw as unknown as Record<string, unknown>;
  if (typeof family !== "string" || family.trim().length === 0) {
    throw new DesignSystemError(
      "INVALID_BYOL_LICENSE",
      "byolLicense.family must be a non-empty string.",
      "byolLicense.family",
    );
  }
  if (typeof provider !== "string" || provider.trim().length === 0) {
    throw new DesignSystemError(
      "INVALID_BYOL_LICENSE",
      "byolLicense.provider must be a non-empty string.",
      "byolLicense.provider",
    );
  }
  if (licenseRequired !== true) {
    throw new DesignSystemError(
      "INVALID_BYOL_LICENSE",
      "byolLicense.licenseRequired must be true.",
      "byolLicense.licenseRequired",
    );
  }
  if (notes !== undefined && typeof notes !== "string") {
    throw new DesignSystemError(
      "INVALID_BYOL_LICENSE",
      "byolLicense.notes must be a string when provided.",
      "byolLicense.notes",
    );
  }
  return {
    family: family.trim(),
    provider: provider.trim(),
    licenseRequired: true,
    ...(notes !== undefined ? { notes } : {}),
  };
}

/**
 * Pure, synchronous, browser-isomorphic UI Typography Engine v1.9 compiler.
 * Accepts a pre-loaded ResolvedTypeChain plus optional font buffers and Brotli decompressor,
 * emitting pure W3C CSS, type.preload.json, type.contract.json, and optional adapters.
 */
export function compileType(
  resolvedChain: ResolvedTypeChain,
  fontBuffers?: FontBufferSource,
  decompressWoff2?: Woff2Decompressor,
  options: CompileTypeOptions = {},
): CompileResult<ResolvedTypeIR> {
  const merged = mergeTypeChain(resolvedChain);
  const diagnostics: Diagnostic[] = [];

  const scopeMode: TypeScopeMode = merged.scopeMode ?? "selectors";
  const baseScope = merged.baseScope ?? "app";
  assertKebabId(baseScope, "baseScope", "baseScope");

  const quarantine = merged.quarantine ?? DEFAULT_TYPE_QUARANTINE;
  for (const sel of quarantine) {
    if (typeof sel !== "string" || sel.trim().length === 0 || UNSAFE_SELECTOR_RE.test(sel)) {
      throw new DesignSystemError(
        "INVALID_QUARANTINE_SELECTOR",
        `Invalid quarantine selector "${String(sel)}".`,
        "quarantine",
      );
    }
  }

  const fluidRangePx = merged.fluidRangePx ?? DEFAULT_FLUID_RANGE_PX;
  const leadingMinNonLatin = merged.leadingMinNonLatin ?? 1.5;
  if (!Number.isFinite(leadingMinNonLatin) || leadingMinNonLatin <= 0) {
    throw new DesignSystemError(
      "INVALID_LEADING_MIN",
      `leadingMinNonLatin must be a positive finite number (received ${String(leadingMinNonLatin)}).`,
      "leadingMinNonLatin",
    );
  }

  // Validate font slots & Tier 1 floor (sans, mono)
  const rawFontKeys = Object.keys(merged.fonts);
  for (const slot of rawFontKeys) {
    assertKebabId(slot, "font slot", `fonts.${slot}`);
  }
  for (const reqSlot of TIER1_REQUIRED_FONT_SLOTS) {
    if (!(reqSlot in merged.fonts)) {
      throw new DesignSystemError(
        "MISSING_REQUIRED_FONT_SLOT",
        `Tier 1 UI Typography requires font slot "${reqSlot}".`,
        `fonts.${reqSlot}`,
      );
    }
  }

  const fontSlotOrder = [
    ...TIER1_REQUIRED_FONT_SLOTS,
    ...rawFontKeys.filter((k) => k !== "sans" && k !== "mono").sort(compareLex),
  ];

  const fontStacks: Record<string, string> = {};
  const fontDescriptions: Record<string, string> = {};
  const fontFaces: ResolvedFontFaceIR[] = [];
  const preloads: TypePreloadEntry[] = [];

  for (const slotName of fontSlotOrder) {
    const slot = merged.fonts[slotName]!;
    if (isHostVarSlot(slot)) {
      if (!slot.hostVar.startsWith("--") || UNSAFE_SELECTOR_RE.test(slot.hostVar)) {
        throw new DesignSystemError(
          "INVALID_HOST_VAR",
          `Font slot "${slotName}" hostVar "${slot.hostVar}" must be a valid CSS custom property starting with "--".`,
          `fonts.${slotName}.hostVar`,
        );
      }
      fontStacks[slotName] = `var(${slot.hostVar}), ${slot.fallback}`;
      fontDescriptions[slotName] = `${slotName} (hostVar)`;
      continue;
    }

    if (isExternalSlot(slot)) {
      fontStacks[slotName] = `"${slot.family}", ${slot.fallback}`;
      fontDescriptions[slotName] = `${slotName} (${slot.family})`;
      continue;
    }

    if (!isSelfHostedSlot(slot) || slot.files.length === 0) {
      throw new DesignSystemError(
        "INVALID_FONT_SLOT",
        `Self-hosted font slot "${slotName}" must declare at least one file entry.`,
        `fonts.${slotName}.files`,
      );
    }

    const baseline = slot.fallbackBase ?? inferFallbackBase(slot.fallback);
    let slotHasCalibration = false;

    for (const file of slot.files) {
      const href = joinFontUrl(slot.fontBaseUrl, file.src);
      const weight = String(file.weight ?? "400");
      const style = file.style ?? "normal";
      const display = file.display ?? slot.display ?? "swap";

      const buf = getFontBuffer(fontBuffers, file.src, href);
      let metrics: ParsedFontMetrics | undefined;
      if (buf) {
        metrics = parseFontMetrics(buf, decompressWoff2);
      } else if (slot.metrics) {
        metrics = slot.metrics;
      } else {
        diagnostics.push({
          level: "warning",
          code: "FONT_METRICS_UNAVAILABLE",
          message: `No binary buffer or pre-calibrated metrics supplied for font "${slot.family}" (${file.src}); skipping calibrated fallback @font-face.`,
          path: `fonts.${slotName}.files`,
        });
      }

      let calibration: CalibratedFallbackMetrics | undefined;
      let fallbackFamily: string | undefined;
      if (metrics) {
        calibration = computeCalibratedFallback(metrics, baseline);
        fallbackFamily = `${slot.family} Fallback`;
        slotHasCalibration = true;
      }

      fontFaces.push({
        slot: slotName,
        family: slot.family,
        src: href,
        weight,
        style,
        display,
        fallbackFamily,
        calibration,
      });

      if (file.preload ?? slot.preload === true) {
        preloads.push({
          href,
          as: "font",
          type: "font/woff2",
          crossorigin: "anonymous",
        });
      }
    }

    fontStacks[slotName] = slotHasCalibration
      ? `"${slot.family}", "${slot.family} Fallback", ${slot.fallback}`
      : `"${slot.family}", ${slot.fallback}`;
    fontDescriptions[slotName] = `${slotName} (${slot.family})`;
  }

  // Validate Tier 1 UI tags
  const extraTags = Object.keys(merged.tags)
    .filter((t) => !(TIER1_UI_TAGS as readonly string[]).includes(t))
    .sort(compareLex);
  for (const tag of Object.keys(merged.tags)) {
    assertTagId(tag, `tags.${tag}`);
  }
  for (const reqTag of TIER1_UI_TAGS) {
    if (!(reqTag in merged.tags)) {
      throw new DesignSystemError(
        "MISSING_REQUIRED_UI_TAG",
        `Tier 1 UI Typography requires tag "${reqTag}".`,
        `tags.${reqTag}`,
      );
    }
  }
  const tagOrder = [...TIER1_UI_TAGS, ...extraTags];

  // Validate Tier 1 7-role Compact App Micro-Scale
  for (const roleName of Object.keys(merged.roles)) {
    assertRoleId(roleName, `roles.${roleName}`);
  }
  for (const reqRole of COMPACT_APP_MICRO_SCALE_ROLES) {
    if (!(reqRole in merged.roles)) {
      throw new DesignSystemError(
        "MISSING_REQUIRED_ROLE",
        `Tier 1 Compact App Micro-Scale requires shared role "${reqRole}".`,
        `roles.${reqRole}`,
      );
    }
  }
  const extraSharedRoles = Object.keys(merged.roles)
    .filter((r) => !(COMPACT_APP_MICRO_SCALE_ROLES as readonly string[]).includes(r))
    .sort(compareLex);
  const sharedRoleOrder = [...COMPACT_APP_MICRO_SCALE_ROLES, ...extraSharedRoles];

  // Scopes & exclusive roles
  const scopeSet = new Set<string>([baseScope, ...Object.keys(merged.scopes)]);
  for (const s of scopeSet) {
    assertKebabId(s, "scope name", `scopes.${s}`);
  }
  const scopeOrder = [
    baseScope,
    ...Array.from(scopeSet)
      .filter((s) => s !== baseScope)
      .sort(compareLex),
  ];

  const scopePaths: Record<string, readonly string[]> = {};
  const exclusiveRolesByScope: Record<string, readonly string[]> = {};
  const exclusiveOwner = new Map<string, string>();
  const sharedRoleSet = new Set<string>(sharedRoleOrder);

  for (const scopeName of scopeOrder) {
    const scopeCfg = merged.scopes[scopeName];
    scopePaths[scopeName] = scopeCfg?.paths ? [...scopeCfg.paths] : [];
    const exNames = Object.keys(scopeCfg?.exclusiveRoles ?? {}).sort(compareLex);
    for (const exName of exNames) {
      assertRoleId(exName, `scopes.${scopeName}.exclusiveRoles.${exName}`);
      if (sharedRoleSet.has(exName)) {
        throw new DesignSystemError(
          "EXCLUSIVE_ROLE_COLLISION",
          `Exclusive role "${exName}" in scope "${scopeName}" collides with a shared role of the same name.`,
          `scopes.${scopeName}.exclusiveRoles.${exName}`,
        );
      }
      const prevOwner = exclusiveOwner.get(exName);
      if (prevOwner !== undefined) {
        throw new DesignSystemError(
          "EXCLUSIVE_ROLE_COLLISION",
          `Exclusive role "${exName}" is declared in multiple scopes ("${prevOwner}" and "${scopeName}").`,
          `scopes.${scopeName}.exclusiveRoles.${exName}`,
        );
      }
      exclusiveOwner.set(exName, scopeName);
    }
    exclusiveRolesByScope[scopeName] = exNames;
  }

  function assertFontExists(slot: string, path: string): void {
    if (!(slot in merged.fonts)) {
      throw new DesignSystemError(
        "UNKNOWN_FONT_SLOT",
        `Referenced unknown font slot "${slot}".`,
        path,
      );
    }
  }

  function resolveTag(tagName: string, cfg: TypeTagStyleConfig, path: string): ResolvedTagValues {
    const font = cfg.font ?? "sans";
    assertFontExists(font, `${path}.font`);
    if (cfg.size === undefined) {
      throw new DesignSystemError(
        "MISSING_TAG_SIZE",
        `Tag "${tagName}" must declare size.`,
        `${path}.size`,
      );
    }
    const compiledSize = compileTypeSize(cfg.size, fluidRangePx, `${path}.size`);
    diagnostics.push(...compiledSize.diagnostics);
    const leadingNum = cfg.leading ?? 1.4;
    if (!Number.isFinite(leadingNum) || leadingNum <= 0) {
      throw new DesignSystemError(
        "INVALID_LEADING",
        `Invalid leading on "${tagName}".`,
        `${path}.leading`,
      );
    }
    return {
      font,
      size: compiledSize.cssValue,
      leading: formatLeading(leadingNum),
      weight: cfg.weight !== undefined ? String(cfg.weight) : undefined,
      style: cfg.style,
      tracking: cfg.tracking,
      transform: cfg.transform,
      wrap: cfg.wrap,
      trim: cfg.trim === true,
      iosZoomSafe: cfg.iosZoomSafe !== false,
    };
  }

  function resolveRole(
    roleName: string,
    cfg: TypeRoleStyleConfig,
    path: string,
  ): ResolvedRoleValues {
    assertFontExists(cfg.font, `${path}.font`);
    const compiledSize = compileTypeSize(cfg.size, fluidRangePx, `${path}.size`);
    diagnostics.push(...compiledSize.diagnostics);
    if (!Number.isFinite(cfg.leading) || cfg.leading <= 0) {
      throw new DesignSystemError(
        "INVALID_LEADING",
        `Invalid leading on role "${roleName}".`,
        `${path}.leading`,
      );
    }
    return {
      font: cfg.font,
      size: compiledSize.cssValue,
      leading: formatLeading(cfg.leading),
      weight: cfg.weight !== undefined ? String(cfg.weight) : "400",
      style: cfg.style ?? "normal",
      stretch: cfg.stretch ?? "normal",
      opticalSizing: cfg.opticalSizing ?? "auto",
      numeric: cfg.numeric ?? "normal",
      features: cfg.features ?? "normal",
      tracking: cfg.tracking ?? "normal",
      transform: cfg.transform ?? "none",
      decoration: cfg.decoration ?? "none",
      wrap: cfg.wrap ?? "wrap",
      trim: cfg.trim === true,
    };
  }

  // Resolve tags across all scopes
  const resolvedTagsByScope: Record<string, Record<string, ResolvedTagValues>> = {};
  for (const scopeName of scopeOrder) {
    const scopeMap: Record<string, ResolvedTagValues> = {};
    const scopeCfg = merged.scopes[scopeName];
    for (const tagName of tagOrder) {
      const mergedTagCfg = mergeStyleObject(
        merged.tags[tagName]!,
        scopeCfg?.tags[tagName],
        `scopes.${scopeName}.tags.${tagName}`,
      );
      scopeMap[tagName] = resolveTag(tagName, mergedTagCfg, `scopes.${scopeName}.tags.${tagName}`);
    }
    resolvedTagsByScope[scopeName] = scopeMap;
  }

  // Resolve shared roles (base + optional scope overrides) and exclusive roles
  const resolvedBaseRoles: Record<string, ResolvedRoleValues> = {};
  for (const roleName of sharedRoleOrder) {
    resolvedBaseRoles[roleName] = resolveRole(
      roleName,
      merged.roles[roleName]!,
      `roles.${roleName}`,
    );
  }

  const resolvedScopedSharedRoles: Record<string, Record<string, ResolvedRoleValues>> = {};
  for (const scopeName of scopeOrder) {
    const scopeCfg = merged.scopes[scopeName];
    const roleOverrides: Record<string, ResolvedRoleValues> = {};
    for (const roleName of Object.keys(scopeCfg?.roles ?? {}).sort(compareLex)) {
      if (!sharedRoleSet.has(roleName)) {
        throw new DesignSystemError(
          "UNKNOWN_SHARED_ROLE_OVERRIDE",
          `Scope "${scopeName}" overrides unknown shared role "${roleName}". Declare new scope-only roles under exclusiveRoles.`,
          `scopes.${scopeName}.roles.${roleName}`,
        );
      }
      const mergedRoleCfg = mergeStyleObject(
        merged.roles[roleName]!,
        scopeCfg!.roles[roleName],
        `scopes.${scopeName}.roles.${roleName}`,
      );
      roleOverrides[roleName] = resolveRole(
        roleName,
        mergedRoleCfg,
        `scopes.${scopeName}.roles.${roleName}`,
      );
    }
    resolvedScopedSharedRoles[scopeName] = roleOverrides;
  }

  const resolvedExclusiveRoles: Record<string, Record<string, ResolvedRoleValues>> = {};
  for (const scopeName of scopeOrder) {
    const exMap: Record<string, ResolvedRoleValues> = {};
    const scopeCfg = merged.scopes[scopeName];
    for (const exName of exclusiveRolesByScope[scopeName]!) {
      exMap[exName] = resolveRole(
        exName,
        scopeCfg!.exclusiveRoles[exName]!,
        `scopes.${scopeName}.exclusiveRoles.${exName}`,
      );
    }
    resolvedExclusiveRoles[scopeName] = exMap;
  }

  const twOpts = resolveTailwindOption(merged.adapters.tailwindV4);
  const byolLicense = validateByolLicense(merged.byolLicense);

  const ir: ResolvedTypeIR = {
    specVersion: TYPE_SPEC_VERSION,
    presetName: merged.preset ?? "custom",
    scopeMode,
    baseScope,
    quarantine: [...quarantine],
    fluidRangePx: [fluidRangePx[0], fluidRangePx[1]],
    leadingMinNonLatin,
    fontSlotOrder,
    fontStacks,
    fontDescriptions,
    fontFaces,
    preloads,
    scopeOrder,
    scopePaths,
    sharedRoleOrder,
    exclusiveRolesByScope,
    tailwindV4Enabled: twOpts.enabled,
    ...(byolLicense ? { byolLicense } : {}),
    ignorePaths: merged.ignorePaths ?? DEFAULT_TYPE_IGNORE_PATHS,
  };

  // Detect varying tag properties across scopes (Dead-Variable Elimination + Complete Scope Emission)
  const tagPropNames = ["font", "size", "leading", "weight", "tracking", "wrap", "trim"] as const;
  type VaryingProp = (typeof tagPropNames)[number];
  const varyingPropsByTag: Record<string, Set<VaryingProp>> = {};

  for (const tagName of tagOrder) {
    const varying = new Set<VaryingProp>();
    for (const prop of tagPropNames) {
      const vals = scopeOrder.map((s) => resolvedTagsByScope[s]![tagName]![prop]);
      if (new Set(vals).size > 1) {
        varying.add(prop);
      }
    }
    varyingPropsByTag[tagName] = varying;
  }

  const inputSizeVaries = varyingPropsByTag["input"]!.has("size");

  // Assemble type.generated.css
  const cssLines: string[] = [
    ...renderManifest(ir),
    "",
    "@layer type.base, type.role, type.safety;",
  ];

  // 1. Self-Hosted Webfonts & Single-Baseline SFNT Calibrated Fallbacks
  if (fontFaces.length > 0) {
    cssLines.push("", "/* 1. Self-Hosted Webfonts & Single-Baseline SFNT Calibrated Fallbacks */");
    const faceCountBySlot = new Map<string, number>();
    for (const face of fontFaces) {
      faceCountBySlot.set(face.slot, (faceCountBySlot.get(face.slot) ?? 0) + 1);
    }

    for (const face of fontFaces) {
      cssLines.push(
        "@font-face {",
        `  font-family: "${face.family}";`,
        `  src: url("${face.src}") format("woff2");`,
        `  font-weight: ${face.weight};`,
        `  font-style: ${face.style};`,
        `  font-display: ${face.display};`,
        "}",
        "",
      );
      if (face.calibration && face.fallbackFamily) {
        cssLines.push("@font-face {");
        cssLines.push(`  font-family: "${face.fallbackFamily}";`);
        cssLines.push(`  src: local("${face.calibration.localName}");`);
        if ((faceCountBySlot.get(face.slot) ?? 1) > 1) {
          cssLines.push(`  font-weight: ${face.weight};`);
          cssLines.push(`  font-style: ${face.style};`);
        }
        cssLines.push(`  size-adjust: ${formatMetricPercent(face.calibration.sizeAdjust)};`);
        cssLines.push(
          `  ascent-override: ${formatMetricPercent(face.calibration.ascentOverride)};`,
        );
        cssLines.push(
          `  descent-override: ${formatMetricPercent(face.calibration.descentOverride)};`,
        );
        cssLines.push(
          `  line-gap-override: ${formatMetricPercent(face.calibration.lineGapOverride)};`,
        );
        cssLines.push("}", "");
      }
    }
  }

  // 2. Shared Font Plumbing, UI Tag Rules & Prose Quarantine (@layer type.base)
  cssLines.push(
    "/* 2. Shared Font Plumbing, UI Tag Rules & Safe Selector Prose Quarantine */",
    "@layer type.base {",
    "  /* Published on :root so external .typeset prose shares calibrated font stacks natively */",
    "  :root {",
  );
  for (const slot of fontSlotOrder) {
    cssLines.push(`    --type-font-${slot}: ${fontStacks[slot]};`);
  }
  cssLines.push(`    --type-leading-min: ${formatLeading(leadingMinNonLatin)};`);
  if (!inputSizeVaries) {
    cssLines.push(`    --type-input-size: ${resolvedTagsByScope[baseScope]!["input"]!.size};`);
  }
  cssLines.push("  }", "");

  // Complete Scope Variable Tables for varying tag properties
  const hasAnyVaryingTagProp = tagOrder.some((t) => varyingPropsByTag[t]!.size > 0);
  if (hasAnyVaryingTagProp) {
    cssLines.push("  /* Complete Scope Variable Tables */");
    for (const scopeName of scopeOrder) {
      const selector =
        scopeName === baseScope
          ? `:root,\n  [data-type-scope="${baseScope}"]`
          : `[data-type-scope="${scopeName}"]`;
      cssLines.push(`  ${selector} {`);
      for (const tagName of tagOrder) {
        const varying = varyingPropsByTag[tagName]!;
        const vals = resolvedTagsByScope[scopeName]![tagName]!;
        if (varying.has("font")) {
          cssLines.push(`    --type-${tagName}-font: var(--type-font-${vals.font});`);
        }
        if (varying.has("size")) {
          cssLines.push(`    --type-${tagName}-size: ${vals.size};`);
        }
        if (varying.has("leading")) {
          cssLines.push(`    --type-${tagName}-leading: ${vals.leading};`);
        }
        if (varying.has("weight")) {
          cssLines.push(`    --type-${tagName}-weight: ${vals.weight ?? "400"};`);
        }
        if (varying.has("tracking")) {
          cssLines.push(`    --type-${tagName}-tracking: ${vals.tracking ?? "normal"};`);
        }
        if (varying.has("wrap")) {
          cssLines.push(`    --type-${tagName}-wrap: ${vals.wrap ?? "wrap"};`);
        }
        if (varying.has("trim")) {
          cssLines.push(`    --type-${tagName}-trim: ${vals.trim ? "trim-both" : "none"};`);
          cssLines.push(`    --type-${tagName}-edge: ${vals.trim ? "cap alphabetic" : "auto"};`);
        }
      }
      cssLines.push("  }", "");
    }
  }

  cssLines.push("  [data-type-container] {", "    container-type: inline-size;", "  }", "");

  const quarantineDescendants = [...quarantine.map((q) => `${q} *`), "[data-type-ignore] *"].join(
    ", ",
  );
  const quarantineStops = [...quarantine, "[data-type-ignore]"].join(", ");

  function renderTagDeclarations(tagName: string, indent: string): string[] {
    const baseVals = resolvedTagsByScope[baseScope]![tagName]!;
    const varying = varyingPropsByTag[tagName]!;
    const decls: string[] = [];

    const leadingVal = varying.has("leading") ? `var(--type-${tagName}-leading)` : baseVals.leading;
    const fontVal = varying.has("font")
      ? `var(--type-${tagName}-font)`
      : `var(--type-font-${baseVals.font})`;
    const sizeVal =
      tagName === "input"
        ? "var(--type-input-size)"
        : varying.has("size")
          ? `var(--type-${tagName}-size)`
          : baseVals.size;

    decls.push(`${indent}--_type-leading: ${leadingVal};`);
    decls.push(`${indent}font-family: ${fontVal};`);
    decls.push(`${indent}font-size: ${sizeVal};`);
    decls.push(`${indent}line-height: var(--_type-leading);`);

    if (varying.has("weight")) {
      decls.push(`${indent}font-weight: var(--type-${tagName}-weight);`);
    } else if (baseVals.weight !== undefined) {
      decls.push(`${indent}font-weight: ${baseVals.weight};`);
    }

    if (baseVals.style !== undefined) {
      decls.push(`${indent}font-style: ${baseVals.style};`);
    }

    if (varying.has("tracking")) {
      decls.push(`${indent}letter-spacing: var(--type-${tagName}-tracking);`);
    } else if (baseVals.tracking !== undefined) {
      decls.push(`${indent}letter-spacing: ${baseVals.tracking};`);
    }

    if (baseVals.transform !== undefined) {
      decls.push(`${indent}text-transform: ${baseVals.transform};`);
    }

    if (varying.has("wrap")) {
      decls.push(`${indent}text-wrap: var(--type-${tagName}-wrap);`);
    } else if (baseVals.wrap !== undefined) {
      decls.push(`${indent}text-wrap: ${baseVals.wrap};`);
    }

    if (varying.has("trim")) {
      decls.push(`${indent}text-box-trim: var(--type-${tagName}-trim);`);
      decls.push(`${indent}text-box-edge: var(--type-${tagName}-edge);`);
    } else if (baseVals.trim) {
      decls.push(`${indent}text-box-trim: trim-both;`);
      decls.push(`${indent}text-box-edge: cap alphabetic;`);
    }

    if (BLOCK_MARGIN_RESET_TAGS.has(tagName)) {
      decls.push(`${indent}margin-block: 0;`);
    }

    return decls;
  }

  if (scopeMode === "selectors") {
    for (const tagName of tagOrder) {
      const sel =
        tagName === "input"
          ? `:where(input, select, textarea):not(${quarantineDescendants}),\n  [data-type-resume] :is(input, select, textarea)`
          : `:where(${tagName}:not(${quarantineDescendants})),\n  [data-type-resume] ${tagName}`;
      cssLines.push(`  ${sel} {`);
      cssLines.push(...renderTagDeclarations(tagName, "    "));
      cssLines.push("  }", "");
    }
  } else {
    cssLines.push(`  @scope (:root, [data-type-resume]) to (${quarantineStops}) {`);
    for (const tagName of tagOrder) {
      const sel = tagName === "input" ? "input, select, textarea" : tagName;
      cssLines.push(`    ${sel} {`);
      cssLines.push(...renderTagDeclarations(tagName, "      "));
      cssLines.push("    }", "");
    }
    if (cssLines[cssLines.length - 1] === "") cssLines.pop();
    cssLines.push("  }", "");
  }

  if (cssLines[cssLines.length - 1] === "") cssLines.pop();
  cssLines.push("}", "");

  // 3. 16-Property Atomic Semantic Roles & Generalized N-Scope Isolation (@layer type.role)
  cssLines.push(
    "/* 3. 16-Property Atomic Semantic Roles & Generalized N-Scope Isolation */",
    "@layer type.role {",
  );

  // Emit shared atomic baseline once for all shared roles + selector-mode exclusive roles
  const baselineRoleSelectors: string[] = sharedRoleOrder.map(
    (roleName) => `[data-type-role="${roleName}"]`,
  );
  if (scopeMode === "selectors") {
    for (const scopeName of scopeOrder) {
      for (const exName of exclusiveRolesByScope[scopeName] ?? []) {
        if (scopeName === baseScope) {
          baselineRoleSelectors.push(`[data-type-role="${exName}"]`);
        } else {
          baselineRoleSelectors.push(
            `[data-type-scope="${scopeName}"] [data-type-role="${exName}"]`,
            `[data-type-scope="${scopeName}"][data-type-role="${exName}"]`,
          );
        }
      }
    }
  }
  if (baselineRoleSelectors.length > 0) {
    cssLines.push(`  ${baselineRoleSelectors.join(",\n  ")} {`);
    cssLines.push(...renderRoleBaselineDeclarations("    "));
    cssLines.push("  }", "");
  }

  for (const roleName of sharedRoleOrder) {
    cssLines.push(`  [data-type-role="${roleName}"] {`);
    cssLines.push(...renderRoleDeltaDeclarations(resolvedBaseRoles[roleName]!, "    "));
    cssLines.push("  }", "");
  }

  for (const scopeName of scopeOrder) {
    const overrides = resolvedScopedSharedRoles[scopeName]!;
    for (const roleName of Object.keys(overrides).sort(compareLex)) {
      cssLines.push(
        `  [data-type-scope="${scopeName}"] [data-type-role="${roleName}"],\n  [data-type-scope="${scopeName}"][data-type-role="${roleName}"] {`,
      );
      cssLines.push(
        ...renderRoleDeltaDeclarations(overrides[roleName]!, "    ", resolvedBaseRoles[roleName]!),
      );
      cssLines.push("  }", "");
    }
  }

  // Exclusive roles per scope (group all selector-mode revert-layer neutralizations into one rule)
  const revertSelectors: string[] = [];
  for (const scopeName of scopeOrder) {
    const exNames = exclusiveRolesByScope[scopeName]!;
    if (exNames.length === 0) continue;

    if (scopeMode === "selectors") {
      for (const exName of exNames) {
        const vals = resolvedExclusiveRoles[scopeName]![exName]!;
        if (scopeName === baseScope) {
          cssLines.push(
            `  [data-type-role="${exName}"],\n  [data-type-scope]:not([data-type-scope="${baseScope}"]) [data-type-scope="${baseScope}"] [data-type-role="${exName}"],\n  [data-type-scope]:not([data-type-scope="${baseScope}"]) [data-type-scope="${baseScope}"][data-type-role="${exName}"] {`,
          );
          cssLines.push(...renderRoleDeltaDeclarations(vals, "    "));
          cssLines.push("  }", "");

          revertSelectors.push(
            `[data-type-scope]:not([data-type-scope="${baseScope}"]) [data-type-role="${exName}"]`,
            `[data-type-scope]:not([data-type-scope="${baseScope}"])[data-type-role="${exName}"]`,
          );
        } else {
          cssLines.push(
            `  [data-type-scope="${scopeName}"] [data-type-role="${exName}"],\n  [data-type-scope="${scopeName}"][data-type-role="${exName}"] {`,
          );
          cssLines.push(...renderRoleDeltaDeclarations(vals, "    "));
          cssLines.push("  }", "");

          revertSelectors.push(
            `[data-type-scope="${scopeName}"] [data-type-scope]:not([data-type-scope="${scopeName}"]) [data-type-role="${exName}"]`,
            `[data-type-scope="${scopeName}"] [data-type-scope]:not([data-type-scope="${scopeName}"])[data-type-role="${exName}"]`,
          );
        }
      }
    } else {
      const rootSel =
        scopeName === baseScope
          ? `:root:not([data-type-scope]), [data-type-scope="${baseScope}"]`
          : `[data-type-scope="${scopeName}"]`;
      cssLines.push(
        `  @scope (${rootSel}) to ([data-type-scope]:not([data-type-scope="${scopeName}"])) {`,
      );
      for (const exName of exNames) {
        const vals = resolvedExclusiveRoles[scopeName]![exName]!;
        cssLines.push(`    [data-type-role="${exName}"] {`);
        cssLines.push(...renderAtomicRoleDeclarations(vals, "      "));
        cssLines.push("    }", "");
      }
      if (cssLines[cssLines.length - 1] === "") cssLines.pop();
      cssLines.push("  }", "");
    }
  }

  if (revertSelectors.length > 0) {
    cssLines.push(`  ${revertSelectors.join(",\n  ")} {`);
    cssLines.push(...renderRevertRoleDeclarations("    "));
    cssLines.push("  }", "");
  }

  if (cssLines[cssLines.length - 1] === "") cssLines.pop();
  cssLines.push("}", "");

  // 4. Quarantined Mobile, Language-Aware Script, UGC & Truncation Safety Layer (@layer type.safety)
  const uiTextTagList = tagOrder.filter((t) => t !== "input").join(", ");
  const iosZoomSafeEnabled = resolvedTagsByScope[baseScope]!["input"]!.iosZoomSafe;

  cssLines.push(
    "/* 4. Quarantined Mobile, Language-Aware Script, UGC & Truncation Safety Layer */",
    "@layer type.safety {",
  );

  if (iosZoomSafeEnabled) {
    cssLines.push("  @media (pointer: coarse) {");
    if (scopeMode === "selectors") {
      cssLines.push(
        `    :where(input, select, textarea):not(${quarantineDescendants}),`,
        "    [data-type-resume] :is(input, select, textarea) {",
        "      font-size: max(1rem, var(--type-input-size, 1rem));",
        "    }",
      );
    } else {
      cssLines.push(
        `    @scope (:root, [data-type-resume]) to (${quarantineStops}) {`,
        "      input,",
        "      select,",
        "      textarea {",
        "        font-size: max(1rem, var(--type-input-size, 1rem));",
        "      }",
        "    }",
      );
    }
    cssLines.push("  }", "");
  }

  cssLines.push(
    `  ${NON_LATIN_LANG_WHERE},`,
    "  [data-type-ugc],",
    "  [data-type-ugc] *,",
    '  :where(.truncate, [class*="line-clamp-"], [data-type-truncate]) {',
    "    text-box-trim: none;",
    "    text-box-edge: auto;",
    "  }",
    "",
  );

  if (scopeMode === "selectors") {
    cssLines.push(
      `  :where(${uiTextTagList}):not(${quarantineDescendants})${NON_LATIN_LANG_IS},`,
      `  [data-type-resume] :is(${uiTextTagList})${NON_LATIN_LANG_IS},`,
      `  [data-type-role]${NON_LATIN_LANG_IS},`,
      `  [data-type-ugc] :is(${uiTextTagList}, [data-type-role]):not(${quarantineDescendants}),`,
      `  :is(${uiTextTagList}, [data-type-role])[data-type-ugc] {`,
      "    line-height: max(var(--_type-leading, 1.5), var(--type-leading-min));",
      "  }",
      "",
      `  :where(${uiTextTagList}):not(${quarantineDescendants})${NON_LATIN_LANG_IS},`,
      `  [data-type-resume] :is(${uiTextTagList})${NON_LATIN_LANG_IS},`,
      `  [data-type-role]${NON_LATIN_LANG_IS} {`,
      "    text-transform: none;",
      "  }",
    );
  } else {
    cssLines.push(
      `  @scope (:root, [data-type-resume]) to (${quarantineStops}) {`,
      `    :is(${uiTextTagList})${NON_LATIN_LANG_IS},`,
      `    [data-type-ugc] :is(${uiTextTagList}),`,
      `    :is(${uiTextTagList})[data-type-ugc] {`,
      "      line-height: max(var(--_type-leading, 1.5), var(--type-leading-min));",
      "    }",
      "",
      `    :is(${uiTextTagList})${NON_LATIN_LANG_IS} {`,
      "      text-transform: none;",
      "    }",
      "  }",
      "",
      `  [data-type-role]${NON_LATIN_LANG_IS},`,
      "  [data-type-ugc] [data-type-role],",
      "  [data-type-role][data-type-ugc] {",
      "    line-height: max(var(--_type-leading, 1.5), var(--type-leading-min));",
      "  }",
      "",
      `  [data-type-role]${NON_LATIN_LANG_IS} {`,
      "    text-transform: none;",
      "  }",
    );
  }

  cssLines.push("", "  [data-type-ugc] {", "    overflow-wrap: anywhere;", "  }", "}");

  const outFiles: Record<string, string> = {
    "styles/type/type.generated.css": cssLines.join("\n"),
    "styles/type/type.preload.json": stableJsonStringify(preloads),
    "styles/type/type.contract.json": stableJsonStringify(buildContractSidecar(ir)),
  };

  if (twOpts.enabled) {
    Object.assign(outFiles, tailwindV4TypeAdapter(ir, twOpts));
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
