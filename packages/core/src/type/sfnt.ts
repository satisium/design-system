import { DesignSystemError } from "../shared/types.js";
import type {
  CalibratedFallbackMetrics,
  FallbackBaseName,
  ParsedFontMetrics,
  Woff2Decompressor,
} from "./types.js";

interface BaselineFontRecord {
  readonly localName: string;
  readonly unitsPerEm: number;
  readonly ascent: number;
  readonly descent: number;
  readonly lineGap: number;
  readonly xAvgCharWidth: number;
}

/**
 * Single-baseline fallback font metrics matched to each CSS generic family
 * (UI Typography v1.9 §4.1 — matching next/font single-baseline calibration).
 */
export const FALLBACK_BASELINES: Readonly<Record<FallbackBaseName, BaselineFontRecord>> = {
  arial: {
    localName: "Arial",
    unitsPerEm: 2048,
    ascent: 1854,
    descent: -434,
    lineGap: 67,
    xAvgCharWidth: 904,
  },
  "times-new-roman": {
    localName: "Times New Roman",
    unitsPerEm: 2048,
    ascent: 1825,
    descent: -443,
    lineGap: 87,
    xAvgCharWidth: 819,
  },
  "courier-new": {
    localName: "Courier New",
    unitsPerEm: 2048,
    ascent: 1705,
    descent: -615,
    lineGap: 0,
    xAvgCharWidth: 1229,
  },
};

const WOFF2_SIGNATURE = 0x774f4632; // "wOF2"
const SFNT_TTF_VERSION = 0x00010000;
const SFNT_OTF_VERSION = 0x4f54544f; // "OTTO"
const SFNT_TRUE_VERSION = 0x74727565; // "true"

const WOFF2_KNOWN_TAGS: readonly string[] = [
  "cmap",
  "head",
  "hhea",
  "hmtx",
  "maxp",
  "name",
  "OS/2",
  "post",
  "cvt ",
  "fpgm",
  "glyf",
  "loca",
  "prep",
  "CFF ",
  "VORG",
  "EBDT",
  "EBLC",
  "gasp",
  "hdmx",
  "kern",
  "LTSH",
  "PCLT",
  "VDMX",
  "vhea",
  "vmtx",
  "BASE",
  "GDEF",
  "GPOS",
  "GSUB",
  "EBSC",
  "JSTF",
  "MATH",
  "CBDT",
  "CBLC",
  "COLR",
  "CPAL",
  "SVG ",
  "sbix",
  "acnt",
  "avar",
  "bdat",
  "bloc",
  "bsln",
  "cvar",
  "fdsc",
  "feat",
  "fmtx",
  "fvar",
  "gvar",
  "hsty",
  "just",
  "lcar",
  "mort",
  "morx",
  "opbd",
  "prop",
  "trak",
  "Zapf",
  "Silf",
  "Glat",
  "Gloc",
  "Feat",
  "Sill",
];

function readAsciiTag(bytes: Uint8Array, offset: number): string {
  if (offset + 4 > bytes.length) {
    throw new DesignSystemError(
      "INVALID_FONT_BINARY",
      "Unexpected end of font binary reading table tag.",
    );
  }
  return String.fromCharCode(
    bytes[offset]!,
    bytes[offset + 1]!,
    bytes[offset + 2]!,
    bytes[offset + 3]!,
  );
}

function readUIntBase128(
  bytes: Uint8Array,
  startOffset: number,
): { value: number; nextOffset: number } {
  let accum = 0;
  let offset = startOffset;
  for (let i = 0; i < 5; i++) {
    if (offset >= bytes.length) {
      throw new DesignSystemError(
        "INVALID_FONT_BINARY",
        "Unexpected end of WOFF2 UIntBase128 value.",
      );
    }
    const dataByte = bytes[offset]!;
    offset += 1;
    if (i === 0 && dataByte === 0x80) {
      throw new DesignSystemError("INVALID_FONT_BINARY", "Invalid WOFF2 UIntBase128 leading zero.");
    }
    if ((accum & 0xfe000000) !== 0) {
      throw new DesignSystemError(
        "INVALID_FONT_BINARY",
        "WOFF2 UIntBase128 value overflows uint32.",
      );
    }
    accum = ((accum << 7) | (dataByte & 0x7f)) >>> 0;
    if ((dataByte & 0x80) === 0) {
      return { value: accum, nextOffset: offset };
    }
  }
  throw new DesignSystemError("INVALID_FONT_BINARY", "WOFF2 UIntBase128 exceeded 5 bytes.");
}

function extractTablesFromRawSfnt(bytes: Uint8Array): Map<string, Uint8Array> {
  if (bytes.length < 12) {
    throw new DesignSystemError(
      "INVALID_FONT_BINARY",
      "SFNT binary is shorter than 12-byte header.",
    );
  }
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const numTables = view.getUint16(4, false);
  const dirEnd = 12 + numTables * 16;
  if (dirEnd > bytes.length) {
    throw new DesignSystemError(
      "INVALID_FONT_BINARY",
      "SFNT table directory exceeds binary length.",
    );
  }

  const tables = new Map<string, Uint8Array>();
  for (let i = 0; i < numTables; i++) {
    const entryOffset = 12 + i * 16;
    const tag = readAsciiTag(bytes, entryOffset);
    const tableOffset = view.getUint32(entryOffset + 8, false);
    const tableLength = view.getUint32(entryOffset + 12, false);
    if (tableOffset + tableLength > bytes.length) {
      throw new DesignSystemError(
        "INVALID_FONT_BINARY",
        `SFNT table "${tag}" range [${tableOffset}, ${tableOffset + tableLength}) exceeds binary length.`,
      );
    }
    tables.set(tag, bytes.subarray(tableOffset, tableOffset + tableLength));
  }
  return tables;
}

function extractTablesFromWoff2(
  bytes: Uint8Array,
  decompressWoff2: Woff2Decompressor | undefined,
): Map<string, Uint8Array> {
  if (!decompressWoff2) {
    throw new DesignSystemError(
      "WOFF2_DECOMPRESSOR_REQUIRED",
      "A decompressWoff2 function (e.g. zlib.brotliDecompressSync or WASM Brotli) is required to parse .woff2 binaries.",
    );
  }
  if (bytes.length < 48) {
    throw new DesignSystemError(
      "INVALID_FONT_BINARY",
      "WOFF2 binary is shorter than 48-byte header.",
    );
  }

  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const numTables = view.getUint16(12, false);
  const totalCompressedSize = view.getUint32(20, false);

  let offset = 48;
  const entries: Array<{ tag: string; storedLength: number }> = [];

  for (let i = 0; i < numTables; i++) {
    if (offset >= bytes.length) {
      throw new DesignSystemError(
        "INVALID_FONT_BINARY",
        "Unexpected end of WOFF2 table directory.",
      );
    }
    const flags = bytes[offset]!;
    offset += 1;
    const tagIndex = flags & 0x3f;
    const transformVersion = (flags >>> 6) & 0x03;

    let tag: string;
    if (tagIndex === 63) {
      tag = readAsciiTag(bytes, offset);
      offset += 4;
    } else {
      tag = WOFF2_KNOWN_TAGS[tagIndex]!;
    }

    const orig = readUIntBase128(bytes, offset);
    offset = orig.nextOffset;

    const isGlyfOrLoca = tag === "glyf" || tag === "loca";
    const hasTransformLength = isGlyfOrLoca
      ? transformVersion !== 3
      : tag === "hmtx"
        ? transformVersion === 1
        : transformVersion !== 0;

    let storedLength = orig.value;
    if (hasTransformLength) {
      const transformed = readUIntBase128(bytes, offset);
      offset = transformed.nextOffset;
      storedLength = transformed.value;
    }

    entries.push({ tag, storedLength });
  }

  if (offset + totalCompressedSize > bytes.length) {
    throw new DesignSystemError(
      "INVALID_FONT_BINARY",
      "WOFF2 compressed data range exceeds binary length.",
    );
  }

  const compressedSlice = bytes.subarray(offset, offset + totalCompressedSize);
  const decompressed = decompressWoff2(compressedSlice);

  const tables = new Map<string, Uint8Array>();
  let streamOffset = 0;
  for (const entry of entries) {
    if (streamOffset + entry.storedLength > decompressed.length) {
      throw new DesignSystemError(
        "INVALID_FONT_BINARY",
        `Decompressed WOFF2 stream truncated while reading table "${entry.tag}".`,
      );
    }
    tables.set(entry.tag, decompressed.subarray(streamOffset, streamOffset + entry.storedLength));
    streamOffset += entry.storedLength;
  }
  return tables;
}

/**
 * Pure-TS SFNT table parser (`head`, `hhea`, `OS/2`).
 * Supports raw SFNT (TTF/OTF) directly and `.woff2` binaries via an injectable Brotli decompressor.
 */
export function parseFontMetrics(
  bytes: Uint8Array,
  decompressWoff2?: Woff2Decompressor,
): ParsedFontMetrics {
  if (bytes.length < 12) {
    throw new DesignSystemError(
      "INVALID_FONT_BINARY",
      "Font binary is too short to be valid SFNT or WOFF2.",
    );
  }

  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const signature = view.getUint32(0, false);

  let tables: Map<string, Uint8Array>;
  if (signature === WOFF2_SIGNATURE) {
    tables = extractTablesFromWoff2(bytes, decompressWoff2);
  } else if (
    signature === SFNT_TTF_VERSION ||
    signature === SFNT_OTF_VERSION ||
    signature === SFNT_TRUE_VERSION
  ) {
    tables = extractTablesFromRawSfnt(bytes);
  } else {
    throw new DesignSystemError(
      "INVALID_FONT_BINARY",
      `Unsupported font signature 0x${signature.toString(16)}. Expected WOFF2 ("wOF2") or SFNT (TTF/OTF).`,
    );
  }

  const head = tables.get("head");
  const hhea = tables.get("hhea");
  const os2 = tables.get("OS/2");

  if (!head || head.length < 54) {
    throw new DesignSystemError(
      "INVALID_FONT_BINARY",
      'Font binary is missing a valid "head" table.',
    );
  }
  if (!hhea || hhea.length < 36) {
    throw new DesignSystemError(
      "INVALID_FONT_BINARY",
      'Font binary is missing a valid "hhea" table.',
    );
  }
  if (!os2 || os2.length < 68) {
    throw new DesignSystemError(
      "INVALID_FONT_BINARY",
      'Font binary is missing a valid "OS/2" table.',
    );
  }

  const headView = new DataView(head.buffer, head.byteOffset, head.byteLength);
  const hheaView = new DataView(hhea.buffer, hhea.byteOffset, hhea.byteLength);
  const os2View = new DataView(os2.buffer, os2.byteOffset, os2.byteLength);

  const unitsPerEm = headView.getUint16(18, false);
  if (unitsPerEm === 0) {
    throw new DesignSystemError("INVALID_FONT_BINARY", "Font head.unitsPerEm cannot be 0.");
  }

  const hheaAscender = hheaView.getInt16(4, false);
  const hheaDescender = hheaView.getInt16(6, false);
  const hheaLineGap = hheaView.getInt16(8, false);

  const xAvgCharWidth = os2View.getInt16(2, false);
  const fsSelection = os2View.getUint16(62, false);
  const useTypoMetrics = (fsSelection & 0x0080) !== 0 && os2.length >= 74;

  let ascent = hheaAscender;
  let descent = hheaDescender;
  let lineGap = hheaLineGap;

  if (useTypoMetrics) {
    const typoAsc = os2View.getInt16(68, false);
    const typoDesc = os2View.getInt16(70, false);
    const typoGap = os2View.getInt16(72, false);
    if (typoAsc > 0) {
      ascent = typoAsc;
      descent = typoDesc;
      lineGap = typoGap;
    }
  }

  return {
    unitsPerEm,
    ascent,
    descent,
    lineGap,
    xAvgCharWidth: xAvgCharWidth > 0 ? xAvgCharWidth : Math.round(unitsPerEm * 0.5),
  };
}

/** Infers the single-baseline fallback generic from a CSS font fallback stack string. */
export function inferFallbackBase(fallbackStack: string): FallbackBaseName {
  const lower = fallbackStack.toLowerCase();
  if (lower.includes("monospace") || lower.includes("courier")) {
    return "courier-new";
  }
  if (
    /(^|[,\s])serif($|[,\s])/.test(lower) ||
    lower.includes("georgia") ||
    lower.includes("times")
  ) {
    return "times-new-roman";
  }
  return "arial";
}

/** Computes exact single-baseline CSS fallback metric overrides (`size-adjust`, `ascent/descent/line-gap-override`). */
export function computeCalibratedFallback(
  metrics: ParsedFontMetrics,
  baselineName: FallbackBaseName,
): CalibratedFallbackMetrics {
  const baseline = FALLBACK_BASELINES[baselineName];
  if (metrics.unitsPerEm <= 0) {
    throw new DesignSystemError("INVALID_FONT_METRICS", "unitsPerEm must be positive.");
  }
  const fontAvgRatio = metrics.xAvgCharWidth / metrics.unitsPerEm;
  const fallbackAvgRatio = baseline.xAvgCharWidth / baseline.unitsPerEm;
  const sizeAdjustRatio = fontAvgRatio > 0 ? fontAvgRatio / fallbackAvgRatio : 1;

  const denom = metrics.unitsPerEm * sizeAdjustRatio;
  const ascentOverride = (metrics.ascent / denom) * 100;
  const descentOverride = (Math.abs(metrics.descent) / denom) * 100;
  const lineGapOverride = (Math.max(0, metrics.lineGap) / denom) * 100;

  return {
    baseline: baselineName,
    localName: baseline.localName,
    sizeAdjust: Math.round(sizeAdjustRatio * 10000) / 100,
    ascentOverride: Math.round(ascentOverride * 100) / 100,
    descentOverride: Math.round(descentOverride * 100) / 100,
    lineGapOverride: Math.round(lineGapOverride * 100) / 100,
  };
}

/** Formats a percentage metric cleanly (e.g. `107.08%`, `0%`). */
export function formatMetricPercent(value: number): string {
  const rounded = Math.round(value * 100) / 100;
  if (rounded === 0) return "0%";
  return `${rounded.toFixed(2)}%`;
}
