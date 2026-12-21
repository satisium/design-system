import { TYPESET_SPEC_VERSION } from "../shared/constants.js";
import { DesignSystemError, type CompileResult } from "../shared/types.js";
import { createVirtualFileMap } from "../shared/virtual-fs.js";
import type { FontSlotConfig, TypesetConfig, TypesetHeadingScaleEntry } from "./types.js";

export interface ResolvedTypesetIR {
  readonly specVersion: typeof TYPESET_SPEC_VERSION;
  readonly skipped: boolean;
  readonly selector?: string;
  readonly italicBlockquote?: boolean;
}

const UNSAFE_CSS_RE = /[;{}\r\n]|\/\*|\*\/|@import|url\s*\(/i;
const SELECTOR_RE = /^\.[a-zA-Z][a-zA-Z0-9_-]*$/;
const RADIUS_KEY_RE = /^[a-z0-9-]+$/;

function assertSafeCss(value: unknown, label: string): string {
  if (typeof value !== "string") {
    throw new DesignSystemError(
      `INVALID_TYPESET_${label}`,
      "Expected a non-empty string.",
      label.toLowerCase(),
    );
  }
  const trimmed = value.trim();
  if (!trimmed || UNSAFE_CSS_RE.test(trimmed)) {
    throw new DesignSystemError(
      `INVALID_TYPESET_${label}`,
      `Unsafe CSS value "${value}".`,
      label.toLowerCase(),
    );
  }
  return trimmed;
}

function assertPositiveRem(value: unknown, label: string): string {
  const num = Number(value);
  if (!Number.isFinite(num) || num <= 0 || num > 10) {
    throw new DesignSystemError(
      `INVALID_TYPESET_${label}`,
      "Expected a rem number in (0, 10].",
      label.toLowerCase(),
    );
  }
  return `${num}rem`;
}

function assertPositiveNum(value: unknown, label: string): string {
  const num = Number(value);
  if (!Number.isFinite(num) || num <= 0 || num > 4) {
    throw new DesignSystemError(
      `INVALID_TYPESET_${label}`,
      "Expected a number in (0, 4].",
      label.toLowerCase(),
    );
  }
  return String(num);
}

function assertRadiusKey(value: unknown, label: string): string {
  if (typeof value !== "string" || !RADIUS_KEY_RE.test(value)) {
    throw new DesignSystemError(
      `INVALID_TYPESET_${label}`,
      `Invalid radius token "${String(value)}".`,
      label.toLowerCase(),
    );
  }
  return `var(--surface-radius-${value})`;
}

function fontStack(
  slotName: string,
  fontsConfig: Readonly<Record<string, FontSlotConfig>>,
): string {
  const def = fontsConfig[slotName];
  const hostVar =
    def && "hostVar" in def && def.hostVar ? `, var(${def.hostVar})` : "";
  const fallback = def?.fallback ?? "system-ui, sans-serif";
  return `var(--type-font-${slotName}${hostVar}, ${fallback})`;
}

interface NormalizedHeading {
  readonly size: string;
  readonly leading: string;
  readonly weight: number;
  readonly tracking: string | null;
  readonly textWrap: string | null;
  readonly muted: boolean;
  readonly marginTop: string | null;
  readonly marginBottom: string | null;
  readonly paddingBottom: string | null;
}

interface NormalizedTypesetConfig {
  readonly selector: string;
  readonly fonts: { readonly body: string; readonly heading: string; readonly mono: string };
  readonly body: { readonly size: string; readonly leading: string };
  readonly headings: Readonly<Record<string, NormalizedHeading>>;
  readonly rhythm: {
    readonly paragraphGap: string;
    readonly listGap: string;
    readonly listItemGap: string;
    readonly listIndent: string;
    readonly hrGap: string;
    readonly scrollMarginTop: string;
  };
  readonly blockquote: {
    readonly italic: boolean;
    readonly markerWidth: string;
    readonly paddingLeft: string;
    readonly marginTop: string;
  };
  readonly code: {
    readonly inlineScale: string;
    readonly inlineRadius: string;
    readonly blockSize: string;
    readonly blockLeading: string;
    readonly blockRadius: string;
    readonly blockPadding: string;
  };
  readonly links: { readonly underlineOffset: string };
  readonly table: {
    readonly fontSize: string;
    readonly padding: string;
    readonly outerRadius: string;
    readonly innerRadius: string;
    readonly cellPadding: string;
    readonly headerPadding: string;
    readonly cellLeading: string;
  };
}

interface RawTypeConfigLike {
  readonly fonts?: Readonly<Record<string, FontSlotConfig>>;
  readonly typeset?: TypesetConfig;
}

function normalizeTypeset(rawTypeConfig: RawTypeConfigLike): NormalizedTypesetConfig | null {
  const raw = rawTypeConfig?.typeset;
  if (!raw) return null;
  if (typeof raw !== "object") {
    throw new DesignSystemError("INVALID_TYPESET_CONFIG", "Expected an object.", "typeset");
  }

  const selector = assertSafeCss(raw.selector ?? ".typeset", "SELECTOR");
  if (!SELECTOR_RE.test(selector)) {
    throw new DesignSystemError(
      "INVALID_TYPESET_SELECTOR",
      `"${selector}" must be a single class selector (e.g. ".typeset").`,
      "typeset.selector",
    );
  }

  const fontsConfig = rawTypeConfig.fonts ?? {};
  const fonts = {
    body: fontStack(raw.fonts?.body ?? "sans", fontsConfig),
    heading: fontStack(raw.fonts?.heading ?? "heading", fontsConfig),
    mono: fontStack(raw.fonts?.mono ?? "mono", fontsConfig),
  };

  const rawScale = raw.scale ?? {};
  const body = {
    size: assertPositiveRem(rawScale.body?.size ?? 0.875, "BODY_SIZE"),
    leading: assertPositiveNum(rawScale.body?.leading ?? 1.65, "BODY_LEADING"),
  };

  const headingDefaults: Record<string, TypesetHeadingScaleEntry> = {
    h1: {
      size: 1.5,
      leading: 1.16,
      weight: 600,
      tracking: "-0.025em",
      textWrap: "balance",
      marginTop: "0.25rem",
    },
    h2: {
      size: 1.25,
      leading: 1.22,
      weight: 600,
      tracking: "-0.02em",
      textWrap: "balance",
      marginTop: "2.25rem",
      marginBottom: "0.875rem",
      paddingBottom: "0.375rem",
    },
    h3: {
      size: 1.0,
      leading: 1.3,
      weight: 600,
      tracking: "-0.015em",
      marginTop: "1.75rem",
      marginBottom: "0.625rem",
    },
    h4: {
      size: 0.875,
      leading: 1.35,
      weight: 600,
      tracking: "-0.01em",
      marginTop: "1.5rem",
      marginBottom: "0.5rem",
    },
    h5: {
      size: 0.875,
      leading: 1.4,
      weight: 500,
      marginTop: "1.25rem",
      marginBottom: "0.375rem",
    },
    h6: {
      size: 0.75,
      leading: 1.4,
      weight: 600,
      muted: true,
      marginTop: "1.25rem",
      marginBottom: "0.375rem",
    },
  };

  const headings: Record<string, NormalizedHeading> = {};
  for (const tag of ["h1", "h2", "h3", "h4", "h5", "h6"] as const) {
    const merged = { ...headingDefaults[tag], ...(rawScale[tag] ?? {}) };
    headings[tag] = {
      size: assertPositiveRem(merged.size, `${tag.toUpperCase()}_SIZE`),
      leading: assertPositiveNum(merged.leading, `${tag.toUpperCase()}_LEADING`),
      weight: Number.isInteger(merged.weight) ? merged.weight! : 600,
      tracking: merged.tracking ? assertSafeCss(merged.tracking, `${tag.toUpperCase()}_TRACKING`) : null,
      textWrap: merged.textWrap ? assertSafeCss(merged.textWrap, `${tag.toUpperCase()}_WRAP`) : null,
      muted: Boolean(merged.muted),
      marginTop: merged.marginTop ? assertSafeCss(merged.marginTop, `${tag.toUpperCase()}_MT`) : null,
      marginBottom: merged.marginBottom
        ? assertSafeCss(merged.marginBottom, `${tag.toUpperCase()}_MB`)
        : null,
      paddingBottom: merged.paddingBottom
        ? assertSafeCss(merged.paddingBottom, `${tag.toUpperCase()}_PB`)
        : null,
    };
  }

  const r = raw.rhythm ?? {};
  const rhythm = {
    paragraphGap: assertSafeCss(r.paragraphGap ?? "1rem", "PARAGRAPH_GAP"),
    listGap: assertSafeCss(r.listGap ?? "1rem", "LIST_GAP"),
    listItemGap: assertSafeCss(r.listItemGap ?? "0.375rem", "LIST_ITEM_GAP"),
    listIndent: assertSafeCss(r.listIndent ?? "1.25rem", "LIST_INDENT"),
    hrGap: assertSafeCss(r.hrGap ?? "1.75rem", "HR_GAP"),
    scrollMarginTop: assertSafeCss(r.scrollMarginTop ?? "5rem", "SCROLL_MARGIN_TOP"),
  };

  const bq = raw.blockquote ?? {};
  const blockquote = {
    italic: Boolean(bq.italic),
    markerWidth: assertSafeCss(bq.markerWidth ?? "2px", "BQ_MARKER"),
    paddingLeft: assertSafeCss(bq.paddingLeft ?? "1rem", "BQ_PL"),
    marginTop: assertSafeCss(bq.marginTop ?? "1.25rem", "BQ_MT"),
  };

  const cd = raw.code ?? {};
  const code = {
    inlineScale: assertSafeCss(cd.inlineScale ?? "0.875em", "CODE_INLINE_SCALE"),
    inlineRadius: assertRadiusKey(cd.inlineRadius ?? "sm", "CODE_INLINE_RADIUS"),
    blockSize: assertPositiveRem(cd.blockSize ?? 0.75, "CODE_BLOCK_SIZE"),
    blockLeading: assertPositiveNum(cd.blockLeading ?? 1.6, "CODE_BLOCK_LEADING"),
    blockRadius: assertRadiusKey(cd.blockRadius ?? "xl", "CODE_BLOCK_RADIUS"),
    blockPadding: assertSafeCss(cd.blockPadding ?? "0.875rem 1rem", "CODE_BLOCK_PADDING"),
  };

  const links = {
    underlineOffset: assertSafeCss(raw.links?.underlineOffset ?? "4px", "LINK_UNDERLINE_OFFSET"),
  };

  const tb = raw.table ?? {};
  const table = {
    fontSize: assertPositiveRem(tb.fontSize ?? 0.75, "TABLE_FONT_SIZE"),
    padding: assertSafeCss(tb.padding ?? "0.25rem", "TABLE_PADDING"),
    outerRadius: assertRadiusKey(tb.outerRadius ?? "2xl", "TABLE_OUTER_RADIUS"),
    innerRadius: assertRadiusKey(tb.innerRadius ?? "xl", "TABLE_INNER_RADIUS"),
    cellPadding: assertSafeCss(tb.cellPadding ?? "0.75rem 0.875rem", "TABLE_CELL_PADDING"),
    headerPadding: assertSafeCss(
      tb.headerPadding ?? "0.25rem 0.875rem 0.625rem",
      "TABLE_HEADER_PADDING",
    ),
    cellLeading: assertPositiveNum(tb.cellLeading ?? 1.55, "TABLE_CELL_LEADING"),
  };

  return { selector, fonts, body, headings, rhythm, blockquote, code, links, table };
}

function renderTypesetCss(cfg: NormalizedTypesetConfig): string {
  const s = cfg.selector;
  const wrapClass = `${s.slice(1)}-table-wrap`;
  const guard = ":not([data-type-resume], [data-type-resume] *)";

  const headingBlocks = Object.entries(cfg.headings).map(([tag, h]) => {
    const lines = [
      `  font-size: ${h.size};`,
      `  line-height: ${h.leading};`,
      `  font-weight: ${h.weight};`,
    ];
    if (h.tracking) lines.push(`  letter-spacing: ${h.tracking};`);
    if (h.textWrap) lines.push(`  text-wrap: ${h.textWrap};`);
    if (h.muted) lines.push("  color: var(--muted-foreground);");
    if (h.marginTop) lines.push(`  margin-top: ${h.marginTop};`);
    if (h.marginBottom) lines.push(`  margin-bottom: ${h.marginBottom};`);
    if (h.paddingBottom) lines.push(`  padding-bottom: ${h.paddingBottom};`);
    return `${s} :where(${tag})${guard} {\n${lines.join("\n")}\n}`;
  });

  const manifest = `/* ============================================================================
 * TYPESET PROSE CONTRACT MANIFEST (Typeset Compiler v${TYPESET_SPEC_VERSION} — Do Not Edit)
 * Source:    design-system/type.config.ts -> typeset
 * Selector:  ${s} (quarantined in @layer type.base before type.generated.css)
 * Scale:     body ${cfg.body.size}/${cfg.body.leading} | h1 ${cfg.headings["h1"]!.size} -> h6 ${cfg.headings["h6"]!.size}
 * Policy:    blockquote italic: ${cfg.blockquote.italic} | code radii: surface tokens | motion tokens
 * Restore:   Wrap interactive UI islands inside MDX with data-type-resume=""
 * ============================================================================ */`;

  return `${manifest}

${s} {
  font-family: ${cfg.fonts.body};
  font-size: ${cfg.body.size};
  line-height: ${cfg.body.leading};
  text-box-trim: none;
  text-box-edge: auto;
}

${s} :where(h1, h2, h3, h4, h5, h6)${guard} {
  font-family: ${cfg.fonts.heading};
  color: var(--foreground);
  scroll-margin-top: ${cfg.rhythm.scrollMarginTop};
  text-box-trim: none;
  text-box-edge: auto;
}

${headingBlocks.join("\n\n")}

${s} :where(p)${guard} {
  font-family: ${cfg.fonts.body};
  font-size: ${cfg.body.size};
  line-height: ${cfg.body.leading};
  text-wrap: pretty;
  color: var(--muted-foreground);
}

${s} :where(p:not(:first-child))${guard} {
  margin-top: ${cfg.rhythm.paragraphGap};
}

${s} :where(ul)${guard} {
  margin-block: ${cfg.rhythm.listGap};
  margin-left: ${cfg.rhythm.listIndent};
  list-style-type: disc;
  font-size: ${cfg.body.size};
  color: var(--muted-foreground);
}

${s} :where(ul li)${guard}::marker {
  color: var(--primary);
}

${s} :where(ol)${guard} {
  margin-block: ${cfg.rhythm.listGap};
  margin-left: ${cfg.rhythm.listIndent};
  list-style-type: decimal;
  font-size: ${cfg.body.size};
  color: var(--muted-foreground);
}

${s} :where(li)${guard} {
  margin-top: ${cfg.rhythm.listItemGap};
  line-height: ${cfg.body.leading};
}

${s} :where(blockquote)${guard} {
  margin-top: ${cfg.blockquote.marginTop};
  border-left: ${cfg.blockquote.markerWidth} solid var(--primary);
  padding-left: ${cfg.blockquote.paddingLeft};
  font-size: ${cfg.body.size};
  line-height: ${cfg.body.leading};
  color: var(--muted-foreground);${cfg.blockquote.italic ? "\n  font-style: italic;" : ""}
}

${s} :where(a)${guard} {
  font-weight: 500;
  color: var(--primary);
  text-decoration: underline;
  text-underline-offset: ${cfg.links.underlineOffset};
  transition: color var(--motion-instant-enter) var(--motion-curve-out);
}

${s} :where(strong)${guard} {
  font-weight: 600;
  color: var(--foreground);
}

${s} :where(hr)${guard} {
  margin-block: ${cfg.rhythm.hrGap};
  border: 0;
  border-top: 1px solid var(--border);
}

${s} :where(code):not(pre code)${guard} {
  position: relative;
  border-radius: ${cfg.code.inlineRadius};
  background-color: var(--muted);
  padding: 0.1rem 0.375rem;
  font-family: ${cfg.fonts.mono};
  font-size: ${cfg.code.inlineScale};
  font-weight: 500;
  color: var(--primary);
}

${s} :where(pre)${guard} {
  margin-top: 1.25rem;
  margin-bottom: 0.875rem;
  overflow-x: auto;
  border-radius: ${cfg.code.blockRadius};
  background-color: var(--muted);
  padding: ${cfg.code.blockPadding};
  font-family: ${cfg.fonts.mono};
  font-size: ${cfg.code.blockSize};
  line-height: ${cfg.code.blockLeading};
}

${s} :where(pre code)${guard} {
  font-family: inherit;
  font-size: inherit;
  background: transparent;
  padding: 0;
  border-radius: 0;
  font-weight: 400;
  color: inherit;
}

${s} :where(.${wrapClass}) {
  margin-block: 1.25rem;
  width: 100%;
  overflow-x: auto;
  border-radius: ${cfg.table.outerRadius};
  background-color: var(--muted);
  padding: ${cfg.table.padding};
}

${s} :where(table)${guard} {
  width: 100%;
  border-collapse: separate;
  border-spacing: 0;
  text-align: left;
  font-size: ${cfg.table.fontSize};
  color: var(--muted-foreground);
}

${s} :where(tbody td)${guard} {
  background-color: var(--background);
  transition: background-color var(--motion-micro-enter) var(--motion-curve-out);
}

${s} :where(tbody tr:first-child td:first-child) {
  border-top-left-radius: ${cfg.table.innerRadius};
}
${s} :where(tbody tr:first-child td:last-child) {
  border-top-right-radius: ${cfg.table.innerRadius};
}
${s} :where(tbody tr:last-child td:first-child) {
  border-bottom-left-radius: ${cfg.table.innerRadius};
}
${s} :where(tbody tr:last-child td:last-child) {
  border-bottom-right-radius: ${cfg.table.innerRadius};
}
${s} :where(tbody tr:hover td) {
  background-color: var(--muted);
}

${s} :where(th)${guard} {
  padding: ${cfg.table.headerPadding};
  vertical-align: bottom;
  font-weight: 500;
  color: var(--foreground);
}

${s} :where(td)${guard} {
  padding: ${cfg.table.cellPadding};
  vertical-align: middle;
  line-height: ${cfg.table.cellLeading};
}
`;
}

/**
 * Pure, synchronous, browser-isomorphic Typeset (Prose) Compiler v1.0.
 * Compiles the optional `typeset` block inside `type.config.ts` into `styles/typeset.css`.
 * Emits zero files when `typeset` is omitted.
 */
export function compileTypeset(rawTypeConfig: RawTypeConfigLike): CompileResult<ResolvedTypesetIR> {
  const cfg = normalizeTypeset(rawTypeConfig);
  if (!cfg) {
    return {
      files: createVirtualFileMap({}),
      diagnostics: [],
      meta: { specVersion: TYPESET_SPEC_VERSION, skipped: true },
    };
  }

  return {
    files: createVirtualFileMap({
      "styles/typeset.css": renderTypesetCss(cfg),
    }),
    diagnostics: [],
    meta: {
      specVersion: TYPESET_SPEC_VERSION,
      skipped: false,
      selector: cfg.selector,
      italicBlockquote: cfg.blockquote.italic,
    },
  };
}
