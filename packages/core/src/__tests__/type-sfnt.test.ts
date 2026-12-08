import { brotliCompressSync, brotliDecompressSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import {
  computeCalibratedFallback,
  DesignSystemError,
  formatMetricPercent,
  inferFallbackBase,
  parseFontMetrics,
} from "../index.js";

function buildSyntheticTables(opts: {
  unitsPerEm: number;
  hheaAscender: number;
  hheaDescender: number;
  hheaLineGap: number;
  xAvgCharWidth: number;
  useTypoMetrics?: boolean;
  typoAscender?: number;
  typoDescender?: number;
  typoLineGap?: number;
}): { head: Uint8Array; hhea: Uint8Array; os2: Uint8Array } {
  const head = new Uint8Array(54);
  new DataView(head.buffer).setUint16(18, opts.unitsPerEm, false);

  const hhea = new Uint8Array(36);
  const hheaView = new DataView(hhea.buffer);
  hheaView.setInt16(4, opts.hheaAscender, false);
  hheaView.setInt16(6, opts.hheaDescender, false);
  hheaView.setInt16(8, opts.hheaLineGap, false);

  const os2 = new Uint8Array(78);
  const os2View = new DataView(os2.buffer);
  os2View.setUint16(0, 4, false);
  os2View.setInt16(2, opts.xAvgCharWidth, false);
  os2View.setUint16(62, opts.useTypoMetrics ? 0x0080 : 0, false);
  os2View.setInt16(68, opts.typoAscender ?? opts.hheaAscender, false);
  os2View.setInt16(70, opts.typoDescender ?? opts.hheaDescender, false);
  os2View.setInt16(72, opts.typoLineGap ?? opts.hheaLineGap, false);

  return { head, hhea, os2 };
}

function buildSyntheticSfnt(tables: Array<{ tag: string; data: Uint8Array }>): Uint8Array {
  const headerSize = 12 + tables.length * 16;
  const totalSize = headerSize + tables.reduce((sum, t) => sum + t.data.length, 0);
  const buf = new Uint8Array(totalSize);
  const view = new DataView(buf.buffer);

  view.setUint32(0, 0x00010000, false);
  view.setUint16(4, tables.length, false);

  let dataOffset = headerSize;
  tables.forEach((t, idx) => {
    const dirOffset = 12 + idx * 16;
    for (let c = 0; c < 4; c++) {
      buf[dirOffset + c] = t.tag.charCodeAt(c);
    }
    view.setUint32(dirOffset + 8, dataOffset, false);
    view.setUint32(dirOffset + 12, t.data.length, false);
    buf.set(t.data, dataOffset);
    dataOffset += t.data.length;
  });

  return buf;
}

function encodeUIntBase128(value: number): number[] {
  const out: number[] = [];
  let v = value >>> 0;
  out.unshift(v & 0x7f);
  v >>>= 7;
  while (v > 0) {
    out.unshift((v & 0x7f) | 0x80);
    v >>>= 7;
  }
  return out;
}

function buildSyntheticWoff2(tables: Array<{ tagIndex: number; data: Uint8Array }>): Uint8Array {
  const rawStreamLen = tables.reduce((sum, t) => sum + t.data.length, 0);
  const rawStream = new Uint8Array(rawStreamLen);
  let cursor = 0;
  for (const t of tables) {
    rawStream.set(t.data, cursor);
    cursor += t.data.length;
  }

  const compressed = new Uint8Array(brotliCompressSync(rawStream));
  const dirBytes: number[] = [];
  for (const t of tables) {
    dirBytes.push(t.tagIndex & 0x3f);
    dirBytes.push(...encodeUIntBase128(t.data.length));
  }

  const totalLen = 48 + dirBytes.length + compressed.length;
  const buf = new Uint8Array(totalLen);
  const view = new DataView(buf.buffer);

  view.setUint32(0, 0x774f4632, false); // "wOF2"
  view.setUint32(4, 0x00010000, false);
  view.setUint32(8, totalLen, false);
  view.setUint16(12, tables.length, false);
  view.setUint32(20, compressed.length, false);
  buf.set(dirBytes, 48);
  buf.set(compressed, 48 + dirBytes.length);
  return buf;
}

describe("Pure-TS SFNT & WOFF2 parser + single-baseline fallback calibration", () => {
  it("parses raw SFNT and Brotli-compressed WOFF2 binaries identically and computes calibrated Arial fallback overrides", () => {
    const { head, hhea, os2 } = buildSyntheticTables({
      unitsPerEm: 2048,
      hheaAscender: 1984,
      hheaDescender: -494,
      hheaLineGap: 0,
      xAvgCharWidth: 968,
    });

    const sfntBytes = buildSyntheticSfnt([
      { tag: "head", data: head },
      { tag: "hhea", data: hhea },
      { tag: "OS/2", data: os2 },
    ]);

    // Known WOFF2 tag indices: head=1, hhea=2, OS/2=6
    const woff2Bytes = buildSyntheticWoff2([
      { tagIndex: 1, data: head },
      { tagIndex: 2, data: hhea },
      { tagIndex: 6, data: os2 },
    ]);

    const fromSfnt = parseFontMetrics(sfntBytes);
    const fromWoff2 = parseFontMetrics(
      woff2Bytes,
      (data) => new Uint8Array(brotliDecompressSync(data)),
    );

    expect(fromSfnt).toEqual({
      unitsPerEm: 2048,
      ascent: 1984,
      descent: -494,
      lineGap: 0,
      xAvgCharWidth: 968,
    });
    expect(fromWoff2).toEqual(fromSfnt);

    const calibrated = computeCalibratedFallback(fromWoff2, "arial");
    expect(calibrated.localName).toBe("Arial");
    expect(calibrated.sizeAdjust).toBeCloseTo(107.08, 1);
    expect(calibrated.ascentOverride).toBeCloseTo(90.47, 1);
    expect(calibrated.descentOverride).toBeCloseTo(22.53, 1);
    expect(formatMetricPercent(calibrated.lineGapOverride)).toBe("0%");
  });

  it("prefers OS/2 sTypo metrics when USE_TYPO_METRICS (fsSelection bit 7) is set", () => {
    const { head, hhea, os2 } = buildSyntheticTables({
      unitsPerEm: 1000,
      hheaAscender: 950,
      hheaDescender: -250,
      hheaLineGap: 50,
      xAvgCharWidth: 500,
      useTypoMetrics: true,
      typoAscender: 880,
      typoDescender: -220,
      typoLineGap: 20,
    });
    const sfnt = buildSyntheticSfnt([
      { tag: "head", data: head },
      { tag: "hhea", data: hhea },
      { tag: "OS/2", data: os2 },
    ]);

    expect(parseFontMetrics(sfnt)).toEqual({
      unitsPerEm: 1000,
      ascent: 880,
      descent: -220,
      lineGap: 20,
      xAvgCharWidth: 500,
    });
  });

  it("infers single-baseline generic fallbacks accurately and throws clear errors on missing decompressor or corrupt binaries", () => {
    expect(inferFallbackBase("system-ui, -apple-system, sans-serif")).toBe("arial");
    expect(inferFallbackBase("Georgia, serif")).toBe("times-new-roman");
    expect(inferFallbackBase("ui-monospace, SFMono-Regular, Menlo, monospace")).toBe("courier-new");

    const { head, hhea, os2 } = buildSyntheticTables({
      unitsPerEm: 1000,
      hheaAscender: 900,
      hheaDescender: -200,
      hheaLineGap: 0,
      xAvgCharWidth: 500,
    });
    const woff2Bytes = buildSyntheticWoff2([
      { tagIndex: 1, data: head },
      { tagIndex: 2, data: hhea },
      { tagIndex: 6, data: os2 },
    ]);

    try {
      parseFontMetrics(woff2Bytes);
      expect.fail("Expected WOFF2_DECOMPRESSOR_REQUIRED");
    } catch (err) {
      expect(err).toBeInstanceOf(DesignSystemError);
      expect((err as DesignSystemError).code).toBe("WOFF2_DECOMPRESSOR_REQUIRED");
    }

    try {
      parseFontMetrics(new Uint8Array([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]));
      expect.fail("Expected INVALID_FONT_BINARY");
    } catch (err) {
      expect(err).toBeInstanceOf(DesignSystemError);
      expect((err as DesignSystemError).code).toBe("INVALID_FONT_BINARY");
    }
  });
});
