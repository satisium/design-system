import type {
  ClassGroup,
  ClassToken,
  CssDeclarationToken,
  CssLayerStatement,
  CssVarRefToken,
  DataAttributeToken,
  FileKind,
  IgnoreDirective,
  IgnoreSocket,
  InlineSpringToken,
  InlineStyleToken,
  LexedFile,
  MotionConfigUsage,
} from "./types.js";

const CSS_EXTENSIONS = new Set([".css", ".pcss", ".postcss", ".scss"]);
const SCRIPT_EXTENSIONS = new Set([".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs"]);
const MARKUP_EXTENSIONS = new Set([".vue", ".svelte", ".astro", ".html", ".htm"]);

const IGNORE_DIRECTIVE_RE =
  /\b(color|type|motion|surface)-engine-ignore\s*:\s*([^\r\n*]+?)(?:\*\/|-->|$)/gi;
const CSS_PROP_RE = /^(?:--[a-zA-Z0-9_-]+|[a-z][a-z0-9-]*)$/;
const CSS_VAR_REF_RE = /\bvar\(\s*(--[a-zA-Z0-9_-]+)/g;
const IMPORTANT_SUFFIX_RE = /\s*!important\s*$/i;

const GLSL_MARKER_RE =
  /\b(?:gl_FragColor|gl_Position|gl_FragCoord|precision\s+(?:lowp|mediump|highp)\s+float|void\s+main\s*\(\s*\)|uniform\s+(?:float|vec[234]|mat[234]|sampler2D))\b/;

const CANVAS_ASSIGN_RE =
  /\.(?:fillStyle|strokeStyle|shadowColor)\s*=\s*(?:"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`)/g;
const CANVAS_COLOR_STOP_RE = /\.addColorStop\s*\([^)]*\)/g;

const STYLE_TAG_RE = /<style\b[^>]*>([\s\S]*?)<\/style>/gi;
const SVG_PAINT_ATTR_RE =
  /\b(?:fill|stroke|stopColor|stop-color|floodColor|flood-color|lightingColor|lighting-color)\s*=\s*(?:"[^"]*"|'[^']*'|\{\s*(?:"[^"]*"|'[^']*')\s*\})/g;

const CLASS_HELPER_CALL_RE = /\b(?:cn|clsx|cva|twMerge|cx|tv)\s*\(/g;
const CLASS_ATTR_START_RE = /(?:\bclassName|\bclass|:class)\s*=\s*/g;
const STYLE_JSX_START_RE = /\bstyle\s*=\s*\{\{/g;
const STYLE_HTML_ATTR_RE = /\bstyle\s*=\s*(?:"([^"]*)"|'([^']*)')/g;
const DATA_ATTR_RE =
  /\b(data-(?:color|type|motion)-[a-z0-9-]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|\{\s*"([^"]*)"\s*\}|\{\s*'([^']*)'\s*\}))?/g;
const INLINE_SPRING_KEY_RE =
  /\b(?:type\s*:\s*(?:"spring"|'spring')|stiffness\s*:\s*\d+(?:\.\d+)?)\b/g;

/** Classifies a file path into css, script, markup, or unknown. */
export function classifyFileKind(filePath: string): FileKind {
  const lower = filePath.toLowerCase();
  const dotIdx = lower.lastIndexOf(".");
  if (dotIdx === -1) return "unknown";
  const ext = lower.slice(dotIdx);
  if (CSS_EXTENSIONS.has(ext)) return "css";
  if (SCRIPT_EXTENSIONS.has(ext)) return "script";
  if (MARKUP_EXTENSIONS.has(ext)) return "markup";
  return "unknown";
}

function buildLineStarts(source: string): number[] {
  const starts: number[] = [0];
  for (let i = 0; i < source.length; i++) {
    if (source.charCodeAt(i) === 10) {
      starts.push(i + 1);
    }
  }
  return starts;
}

function offsetToLine(lineStarts: readonly number[], offset: number): number {
  let lo = 0;
  let hi = lineStarts.length - 1;
  while (lo <= hi) {
    const mid = (lo + hi) >>> 1;
    if (lineStarts[mid]! <= offset) {
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }
  return hi + 1;
}

function preserveNewlines(chunk: string): string {
  return chunk.replace(/[^\n]/g, " ");
}

function collectIgnoreDirectives(
  commentText: string,
  baseLine: number,
  out: IgnoreDirective[],
): void {
  const lines = commentText.split("\n");
  for (let i = 0; i < lines.length; i++) {
    const lineText = lines[i]!;
    IGNORE_DIRECTIVE_RE.lastIndex = 0;
    let match: RegExpExecArray | null;
    while ((match = IGNORE_DIRECTIVE_RE.exec(lineText)) !== null) {
      const socket = match[1]!.toLowerCase() as IgnoreSocket;
      const reason = match[2]!.trim();
      if (reason.length > 0) {
        out.push({ socket, line: baseLine + i, reason });
      }
    }
  }
}

/**
 * Returns true if a violation on `line` for `socket` is suppressed by an auditable
 * `// <socket>-engine-ignore: <reason>` directive on the same line or immediately preceding line.
 */
export function isIgnoredLine(
  directives: readonly IgnoreDirective[],
  socket: IgnoreSocket,
  line: number,
): boolean {
  for (const dir of directives) {
    if (dir.socket === socket && (dir.line === line || dir.line === line - 1)) {
      return true;
    }
  }
  return false;
}

function extractCssVarRefs(text: string, line: number, out: CssVarRefToken[]): void {
  CSS_VAR_REF_RE.lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = CSS_VAR_REF_RE.exec(text)) !== null) {
    out.push({ name: match[1]!, line });
  }
}

interface CssLexResult {
  readonly cssLayers: CssLayerStatement[];
  readonly cssDeclarations: CssDeclarationToken[];
  readonly cssVarRefs: CssVarRefToken[];
  readonly ignoreDirectives: IgnoreDirective[];
}

/** Single-pass CSS lexer tracking `@layer`, `@keyframes`, `@media (prefers-reduced-motion)`, and declarations. */
export function lexCss(source: string, lineOffset = 0): CssLexResult {
  const cssLayers: CssLayerStatement[] = [];
  const cssDeclarations: CssDeclarationToken[] = [];
  const cssVarRefs: CssVarRefToken[] = [];
  const ignoreDirectives: IgnoreDirective[] = [];

  const blockStack: Array<"keyframes" | "reduced-motion" | "other"> = [];
  let keyframesDepth = 0;
  let reducedMotionDepth = 0;
  let parenDepth = 0;
  let line = 1 + lineOffset;
  let buf = "";
  let bufStartLine = line;

  const flushDeclaration = (): void => {
    const trimmed = buf.trim();
    const startLine = bufStartLine;
    buf = "";
    if (trimmed.length === 0) return;

    if (trimmed.startsWith("@")) {
      const layerMatch = /^@layer\s+([^;{]+)$/i.exec(trimmed);
      if (layerMatch) {
        const layers = layerMatch[1]!
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean);
        if (layers.length > 0) {
          cssLayers.push({ layers, line: startLine });
        }
      }
      return;
    }

    if (blockStack.length === 0) return;
    const colonIdx = trimmed.indexOf(":");
    if (colonIdx === -1) return;

    const property = trimmed.slice(0, colonIdx).trim().toLowerCase();
    if (!CSS_PROP_RE.test(property)) return;

    const rawValue = trimmed.slice(colonIdx + 1).trim();
    const important = IMPORTANT_SUFFIX_RE.test(rawValue);
    const value = important ? rawValue.replace(IMPORTANT_SUFFIX_RE, "").trim() : rawValue;

    cssDeclarations.push({
      property,
      value,
      line: startLine,
      important,
      inKeyframes: keyframesDepth > 0,
      inReducedMotion: reducedMotionDepth > 0,
    });
    extractCssVarRefs(value, startLine, cssVarRefs);
  };

  for (let i = 0; i < source.length; i++) {
    const ch = source[i]!;
    const next = source[i + 1];

    // CSS block comment
    if (ch === "/" && next === "*") {
      const commentStartLine = line;
      const start = i + 2;
      i += 2;
      while (i < source.length) {
        if (source[i] === "\n") line += 1;
        if (source[i] === "*" && source[i + 1] === "/") {
          collectIgnoreDirectives(source.slice(start, i), commentStartLine, ignoreDirectives);
          i += 1;
          break;
        }
        i += 1;
      }
      continue;
    }

    // Quoted string inside CSS value
    if (ch === '"' || ch === "'") {
      if (buf.length === 0) bufStartLine = line;
      const quote = ch;
      buf += ch;
      i += 1;
      while (i < source.length) {
        const c = source[i]!;
        buf += c;
        if (c === "\n") line += 1;
        if (c === "\\" && i + 1 < source.length) {
          i += 1;
          const esc = source[i]!;
          buf += esc;
          if (esc === "\n") line += 1;
        } else if (c === quote) {
          break;
        }
        i += 1;
      }
      continue;
    }

    if (ch === "\n") {
      line += 1;
      if (buf.length > 0) buf += "\n";
      continue;
    }

    if (ch === "(") {
      parenDepth += 1;
      if (buf.length === 0) bufStartLine = line;
      buf += ch;
      continue;
    }

    if (ch === ")") {
      if (parenDepth > 0) parenDepth -= 1;
      if (buf.length === 0) bufStartLine = line;
      buf += ch;
      continue;
    }

    if (parenDepth === 0 && ch === ";") {
      flushDeclaration();
      continue;
    }

    if (parenDepth === 0 && ch === "{") {
      const prelude = buf.trim().toLowerCase();
      buf = "";
      let kind: "keyframes" | "reduced-motion" | "other" = "other";
      if (/^@(?:-[a-z]+-)?keyframes\b/.test(prelude)) {
        kind = "keyframes";
        keyframesDepth += 1;
      } else if (/^@media\b/.test(prelude) && prelude.includes("prefers-reduced-motion")) {
        kind = "reduced-motion";
        reducedMotionDepth += 1;
      }
      blockStack.push(kind);
      continue;
    }

    if (parenDepth === 0 && ch === "}") {
      flushDeclaration();
      const popped = blockStack.pop();
      if (popped === "keyframes" && keyframesDepth > 0) keyframesDepth -= 1;
      if (popped === "reduced-motion" && reducedMotionDepth > 0) reducedMotionDepth -= 1;
      continue;
    }

    if (buf.length === 0 && /\s/.test(ch)) continue;
    if (buf.length === 0) bufStartLine = line;
    buf += ch;
  }

  flushDeclaration();
  return { cssLayers, cssDeclarations, cssVarRefs, ignoreDirectives };
}

interface MaskedScriptResult {
  readonly masked: string;
  readonly bareCode: string;
  readonly ignoreDirectives: IgnoreDirective[];
}

function isRegexStartContext(prevNonWs: string): boolean {
  return prevNonWs === "" || "([{:;,=!?&|+~^-*<>".includes(prevNonWs);
}

/**
 * Single linear pass over script/markup source:
 * - Strips JS/CSS/HTML comments while collecting `*-engine-ignore:` directives.
 * - Masks tagged/heuristic GLSL/WGSL shader template literals.
 * - Produces `bareCode` (comments + string/template contents blanked, newlines preserved).
 */
function maskScriptAndMarkup(source: string): MaskedScriptResult {
  const ignoreDirectives: IgnoreDirective[] = [];
  const maskedChars: string[] = [];
  const bareChars: string[] = [];

  let line = 1;
  let prevNonWs = "";
  let prevIdent = "";

  const pushBoth = (ch: string): void => {
    maskedChars.push(ch);
    bareChars.push(ch);
  };

  for (let i = 0; i < source.length; i++) {
    const ch = source[i]!;
    const next = source[i + 1];

    // Single-line JS comment
    if (ch === "/" && next === "/") {
      const start = i + 2;
      const startLine = line;
      while (i < source.length && source[i] !== "\n") {
        maskedChars.push(" ");
        bareChars.push(" ");
        i += 1;
      }
      collectIgnoreDirectives(source.slice(start, i), startLine, ignoreDirectives);
      if (i < source.length && source[i] === "\n") {
        pushBoth("\n");
        line += 1;
      }
      continue;
    }

    // Multi-line JS/CSS comment
    if (ch === "/" && next === "*") {
      const start = i + 2;
      const startLine = line;
      maskedChars.push(" ", " ");
      bareChars.push(" ", " ");
      i += 2;
      while (i < source.length) {
        if (source[i] === "*" && source[i + 1] === "/") {
          collectIgnoreDirectives(source.slice(start, i), startLine, ignoreDirectives);
          maskedChars.push(" ", " ");
          bareChars.push(" ", " ");
          i += 1;
          break;
        }
        const c = source[i]!;
        if (c === "\n") {
          pushBoth("\n");
          line += 1;
        } else {
          maskedChars.push(" ");
          bareChars.push(" ");
        }
        i += 1;
      }
      continue;
    }

    // HTML / Vue / Svelte / Astro comment
    if (ch === "<" && source.slice(i, i + 4) === "<!--") {
      const start = i + 4;
      const startLine = line;
      for (let k = 0; k < 4; k++) {
        maskedChars.push(" ");
        bareChars.push(" ");
      }
      i += 4;
      while (i < source.length) {
        if (source.slice(i, i + 3) === "-->") {
          collectIgnoreDirectives(source.slice(start, i), startLine, ignoreDirectives);
          for (let k = 0; k < 3; k++) {
            maskedChars.push(" ");
            bareChars.push(" ");
          }
          i += 2;
          break;
        }
        const c = source[i]!;
        if (c === "\n") {
          pushBoth("\n");
          line += 1;
        } else {
          maskedChars.push(" ");
          bareChars.push(" ");
        }
        i += 1;
      }
      continue;
    }

    // Regex literal check (single-line only; rewinds if unclosed)
    if (ch === "/" && next !== "/" && next !== "*" && isRegexStartContext(prevNonWs)) {
      let j = i + 1;
      let inCharClass = false;
      let closed = false;
      while (j < source.length) {
        const rc = source[j]!;
        if (rc === "\n") break;
        if (rc === "\\" && j + 1 < source.length) {
          j += 2;
          continue;
        }
        if (rc === "[") inCharClass = true;
        else if (rc === "]") inCharClass = false;
        else if (rc === "/" && !inCharClass) {
          closed = true;
          break;
        }
        j += 1;
      }
      if (closed) {
        let end = j + 1;
        while (end < source.length && /[a-z]/i.test(source[end]!)) {
          end += 1;
        }
        for (let k = i; k < end; k++) {
          maskedChars.push(" ");
          bareChars.push(" ");
        }
        i = end - 1;
        prevNonWs = "/";
        prevIdent = "";
        continue;
      }
    }

    // Quoted string literal ('...' or "...")
    if (ch === '"' || ch === "'") {
      const quote = ch;
      const strStart = i;
      i += 1;
      while (i < source.length) {
        const c = source[i]!;
        if (c === "\\" && i + 1 < source.length) {
          if (source[i + 1] === "\n") line += 1;
          i += 2;
          continue;
        }
        if (c === "\n") line += 1;
        if (c === quote) break;
        i += 1;
      }
      const raw = source.slice(strStart, i + 1);
      const isShaderStr = GLSL_MARKER_RE.test(raw);
      if (isShaderStr) {
        const blank = preserveNewlines(raw);
        maskedChars.push(blank);
        bareChars.push(blank);
      } else {
        maskedChars.push(raw);
        bareChars.push(preserveNewlines(raw));
      }
      prevNonWs = quote;
      prevIdent = "";
      continue;
    }

    // Template literal (`...`)
    if (ch === "`") {
      const tplStart = i;
      const isShaderTag = prevIdent === "glsl" || prevIdent === "wgsl";
      i += 1;
      let exprBraceDepth = 0;
      while (i < source.length) {
        const c = source[i]!;
        if (c === "\\" && i + 1 < source.length) {
          if (source[i + 1] === "\n") line += 1;
          i += 2;
          continue;
        }
        if (c === "\n") line += 1;
        if (exprBraceDepth === 0 && c === "$" && source[i + 1] === "{") {
          exprBraceDepth = 1;
          i += 2;
          continue;
        }
        if (exprBraceDepth > 0) {
          if (c === "{") exprBraceDepth += 1;
          else if (c === "}") exprBraceDepth -= 1;
          i += 1;
          continue;
        }
        if (c === "`") break;
        i += 1;
      }
      const raw = source.slice(tplStart, i + 1);
      if (isShaderTag || GLSL_MARKER_RE.test(raw)) {
        const blank = preserveNewlines(raw);
        maskedChars.push(blank);
        bareChars.push(blank);
      } else {
        maskedChars.push(raw);
        bareChars.push(preserveNewlines(raw));
      }
      prevNonWs = "`";
      prevIdent = "";
      continue;
    }

    if (ch === "\n") {
      pushBoth("\n");
      line += 1;
      continue;
    }

    pushBoth(ch);
    if (!/\s/.test(ch)) {
      prevNonWs = ch;
      if (/[a-zA-Z0-9_$]/.test(ch)) {
        prevIdent += ch;
      } else {
        prevIdent = "";
      }
    } else if (prevIdent.length > 0) {
      // keep prevIdent only if whitespace is absent before template tag
      prevIdent = "";
    }
  }

  return {
    masked: maskedChars.join(""),
    bareCode: bareChars.join(""),
    ignoreDirectives,
  };
}

function findMatchingDelimiter(
  source: string,
  openIndex: number,
  openCh: string,
  closeCh: string,
): number {
  let depth = 0;
  for (let i = openIndex; i < source.length; i++) {
    const ch = source[i]!;
    if (ch === '"' || ch === "'" || ch === "`") {
      const q = ch;
      i += 1;
      while (i < source.length) {
        if (source[i] === "\\" && i + 1 < source.length) {
          i += 2;
          continue;
        }
        if (source[i] === q) break;
        i += 1;
      }
      continue;
    }
    if (ch === openCh) {
      depth += 1;
    } else if (ch === closeCh) {
      depth -= 1;
      if (depth === 0) return i;
    }
  }
  return -1;
}

/**
 * Splits a whitespace-delimited class chunk so adjacent Tailwind arbitrary-variant classes
 * glued without whitespace (e.g. `[&_span.line]:px-4[&_span.line]:min-h-[1.5rem]`)
 * never fuse into a single token, while keeping arbitrary value brackets (`min-h-[1.5rem]`) intact.
 */
function splitAdjacentClassTokens(tok: string): Array<{ text: string; offset: number }> {
  const parts: Array<{ text: string; offset: number }> = [];
  let start = 0;
  let i = 0;
  let bracketDepth = 0;

  while (i < tok.length) {
    const ch = tok[i]!;
    if (ch === "[") {
      if (bracketDepth === 0 && i > start) {
        const prev = tok[i - 1]!;
        if (prev !== "-" && prev !== ":" && prev !== "/") {
          let depth = 1;
          let j = i + 1;
          while (j < tok.length && depth > 0) {
            if (tok[j] === "[") depth += 1;
            else if (tok[j] === "]") depth -= 1;
            j += 1;
          }
          if (depth === 0 && tok[j] === ":") {
            parts.push({ text: tok.slice(start, i), offset: start });
            start = i;
            bracketDepth = 1;
            i += 1;
            continue;
          }
        }
      }
      bracketDepth += 1;
    } else if (ch === "]" && bracketDepth > 0) {
      bracketDepth -= 1;
    }
    i += 1;
  }

  if (start < tok.length) {
    parts.push({ text: tok.slice(start), offset: start });
  }
  return parts;
}

function pushClassTokensFromChunk(
  chunk: string,
  chunkStartOffset: number,
  lineStarts: readonly number[],
  out: ClassToken[],
  cssVarRefs: CssVarRefToken[],
): void {
  const tokenRe = /\S+/g;
  let match: RegExpExecArray | null;
  while ((match = tokenRe.exec(chunk)) !== null) {
    const rawTok = match[0]!;
    const subTokens = rawTok.includes("[")
      ? splitAdjacentClassTokens(rawTok)
      : [{ text: rawTok, offset: 0 }];
    for (let s = 0; s < subTokens.length; s++) {
      const { text: tok, offset } = subTokens[s]!;
      const line = offsetToLine(lineStarts, chunkStartOffset + match.index + offset);
      out.push({ token: tok, line });
      if (tok.includes("var(--")) {
        extractCssVarRefs(tok, line, cssVarRefs);
      }
    }
  }
}

function extractStringChunksFromExpr(
  source: string,
  start: number,
  end: number,
  lineStarts: readonly number[],
  out: ClassToken[],
  cssVarRefs: CssVarRefToken[],
): void {
  for (let i = start; i < end; i++) {
    const ch = source[i]!;
    if (ch === '"' || ch === "'") {
      const q = ch;
      const contentStart = i + 1;
      i += 1;
      while (i < end) {
        if (source[i] === "\\" && i + 1 < end) {
          i += 2;
          continue;
        }
        if (source[i] === q) break;
        i += 1;
      }
      pushClassTokensFromChunk(
        source.slice(contentStart, i),
        contentStart,
        lineStarts,
        out,
        cssVarRefs,
      );
      continue;
    }
    if (ch === "`") {
      let segStart = i + 1;
      i += 1;
      let exprDepth = 0;
      while (i < end) {
        const c = source[i]!;
        if (c === "\\" && i + 1 < end) {
          i += 2;
          continue;
        }
        if (exprDepth === 0 && c === "$" && source[i + 1] === "{") {
          pushClassTokensFromChunk(
            source.slice(segStart, i),
            segStart,
            lineStarts,
            out,
            cssVarRefs,
          );
          const closeBrace = findMatchingDelimiter(source, i + 1, "{", "}");
          if (closeBrace === -1 || closeBrace >= end) {
            exprDepth = 1;
            i += 2;
            continue;
          }
          extractStringChunksFromExpr(source, i + 2, closeBrace, lineStarts, out, cssVarRefs);
          i = closeBrace;
          segStart = closeBrace + 1;
          i += 1;
          continue;
        }
        if (exprDepth === 0 && c === "`") {
          pushClassTokensFromChunk(
            source.slice(segStart, i),
            segStart,
            lineStarts,
            out,
            cssVarRefs,
          );
          break;
        }
        i += 1;
      }
    }
  }
}

function parseJsxStyleObject(
  body: string,
  bodyOffset: number,
  lineStarts: readonly number[],
  out: InlineStyleToken[],
  cssVarRefs: CssVarRefToken[],
): void {
  const pairRe =
    /(?:["'](--[a-zA-Z0-9_-]+|[a-zA-Z][a-zA-Z0-9-]*)["']|\b([a-zA-Z][a-zA-Z0-9]*))\s*:\s*("([^"\\]*(?:\\.[^"\\]*)*)"|'([^'\\]*(?:\\.[^'\\]*)*)'|`([^`\\]*(?:\\.[^`\\]*)*)`|(-?\d+(?:\.\d+)?))/g;
  let match: RegExpExecArray | null;
  while ((match = pairRe.exec(body)) !== null) {
    const property = (match[1] ?? match[2] ?? "").trim();
    const value = (match[4] ?? match[5] ?? match[6] ?? match[7] ?? "").trim();
    if (!property) continue;
    const line = offsetToLine(lineStarts, bodyOffset + match.index);
    out.push({ property, value, line });
    if (value.includes("var(--")) {
      extractCssVarRefs(value, line, cssVarRefs);
    }
  }
}

function parseHtmlStyleString(
  raw: string,
  baseOffset: number,
  lineStarts: readonly number[],
  out: InlineStyleToken[],
  cssVarRefs: CssVarRefToken[],
): void {
  let cursor = 0;
  for (const part of raw.split(";")) {
    const colonIdx = part.indexOf(":");
    if (colonIdx !== -1) {
      const property = part.slice(0, colonIdx).trim().toLowerCase();
      const value = part.slice(colonIdx + 1).trim();
      if (CSS_PROP_RE.test(property)) {
        const line = offsetToLine(lineStarts, baseOffset + cursor);
        out.push({ property, value, line });
        if (value.includes("var(--")) {
          extractCssVarRefs(value, line, cssVarRefs);
        }
      }
    }
    cursor += part.length + 1;
  }
}

interface JsxTagSpan {
  readonly tagName: string;
  readonly start: number;
  readonly end: number;
}

const JSX_OPEN_TAG_RE = /<([A-Za-z][A-Za-z0-9.]*)(?=[\s>/])/g;
const MOTION_CONFIG_REDUCED_USER_RE =
  /\breducedMotion\s*=\s*(?:"user"|'user'|\{\s*(?:"user"|'user')\s*\})/;
const MOTION_CONFIG_PROP_RE = /\breducedMotion\s*=/;
const MOTION_CONFIG_NEVER_RE =
  /\breducedMotion\s*=\s*(?:"never"|'never'|\{\s*(?:"never"|'never')\s*\})/;

function findJsxTagClose(masked: string, nameEnd: number): number {
  let braceDepth = 0;
  for (let i = nameEnd; i < masked.length; i++) {
    const ch = masked[i]!;
    if (ch === '"' || ch === "'" || ch === "`") {
      const q = ch;
      i += 1;
      while (i < masked.length) {
        if (masked[i] === "\\" && i + 1 < masked.length) {
          i += 2;
          continue;
        }
        if (masked[i] === q) break;
        i += 1;
      }
      continue;
    }
    if (ch === "{") {
      braceDepth += 1;
    } else if (ch === "}") {
      if (braceDepth > 0) braceDepth -= 1;
    } else if (ch === ">" && braceDepth === 0) {
      return i;
    }
  }
  return -1;
}

function extractJsxTagMetadata(
  bareCode: string,
  masked: string,
  lineStarts: readonly number[],
): {
  readonly tagSpans: JsxTagSpan[];
  readonly rawSelectLines: number[];
  readonly motionConfigs: MotionConfigUsage[];
} {
  const tagSpans: JsxTagSpan[] = [];
  const rawSelectLines: number[] = [];
  const motionConfigs: MotionConfigUsage[] = [];

  JSX_OPEN_TAG_RE.lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = JSX_OPEN_TAG_RE.exec(bareCode)) !== null) {
    const start = match.index;
    const prevCh = start > 0 ? bareCode[start - 1]! : "";
    if (start > 0 && !/[\s({[?:,;=>!&|]/.test(prevCh)) continue;

    const tagName = match[1]!;
    const end = findJsxTagClose(masked, start + 1 + tagName.length);
    if (end === -1) continue;

    tagSpans.push({ tagName, start, end });
    const line = offsetToLine(lineStarts, start);

    if (tagName === "select") {
      rawSelectLines.push(line);
    } else if (tagName === "MotionConfig" || tagName.endsWith(".MotionConfig")) {
      const openSlice = masked.slice(start, end + 1);
      const hasProp = MOTION_CONFIG_PROP_RE.test(openSlice);
      const isNever = MOTION_CONFIG_NEVER_RE.test(openSlice);
      motionConfigs.push({
        line,
        hasReducedMotionUser: MOTION_CONFIG_REDUCED_USER_RE.test(openSlice),
        isExplicitInvalid: !hasProp || isNever,
      });
    }
  }

  return { tagSpans, rawSelectLines, motionConfigs };
}

function findEnclosingJsxTag(tagSpans: readonly JsxTagSpan[], offset: number): string | undefined {
  let lo = 0;
  let hi = tagSpans.length - 1;
  while (lo <= hi) {
    const mid = (lo + hi) >>> 1;
    const span = tagSpans[mid]!;
    if (offset < span.start) {
      hi = mid - 1;
    } else if (offset > span.end) {
      lo = mid + 1;
    } else {
      return span.tagName;
    }
  }
  return undefined;
}

/** Single-pass lexer for TSX/JS/Vue/Svelte/Astro/HTML files. */
export function lexMarkupScript(
  filePath: string,
  source: string,
  kind: "script" | "markup",
): LexedFile {
  const lineStarts = buildLineStarts(source);
  const cssLayers: CssLayerStatement[] = [];
  const cssDeclarations: CssDeclarationToken[] = [];
  const classTokens: ClassToken[] = [];
  const classGroups: ClassGroup[] = [];
  const inlineStyles: InlineStyleToken[] = [];
  const dataAttributes: DataAttributeToken[] = [];
  const cssVarRefs: CssVarRefToken[] = [];
  const inlineSprings: InlineSpringToken[] = [];
  const ignoreDirectives: IgnoreDirective[] = [];

  // 1. Extract & lex embedded <style> blocks for markup files (Vue/Svelte/Astro/HTML)
  let preMasked = source;
  if (kind === "markup") {
    STYLE_TAG_RE.lastIndex = 0;
    preMasked = source.replace(STYLE_TAG_RE, (fullMatch, body: string, offset: number) => {
      const openEnd = fullMatch.indexOf(">");
      const bodyStartLine = offsetToLine(lineStarts, offset + openEnd + 1) - 1;
      const cssRes = lexCss(body, bodyStartLine);
      cssLayers.push(...cssRes.cssLayers);
      cssDeclarations.push(...cssRes.cssDeclarations);
      cssVarRefs.push(...cssRes.cssVarRefs);
      ignoreDirectives.push(...cssRes.ignoreDirectives);
      return preserveNewlines(fullMatch);
    });
  }

  // 2. Single linear pass: strip comments & shaders, collect ignore directives
  const {
    masked: commentFree,
    bareCode,
    ignoreDirectives: scriptIgnores,
  } = maskScriptAndMarkup(preMasked);
  ignoreDirectives.push(...scriptIgnores);

  // 3. Mask Canvas 2D color assignments/calls and inline SVG paint attributes
  const masked = commentFree
    .replace(CANVAS_ASSIGN_RE, preserveNewlines)
    .replace(CANVAS_COLOR_STOP_RE, preserveNewlines)
    .replace(SVG_PAINT_ATTR_RE, preserveNewlines);

  // 3b. Extract JSX opening tag spans, raw <select> tags, and <MotionConfig> usages
  const { tagSpans, rawSelectLines, motionConfigs } = extractJsxTagMetadata(
    bareCode,
    masked,
    lineStarts,
  );

  // 4. Extract className / class / :class attributes
  const extractedRanges: Array<[number, number]> = [];
  const overlapsExtracted = (s: number, e: number): boolean =>
    extractedRanges.some(([rs, re]) => s >= rs && e <= re);

  CLASS_ATTR_START_RE.lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = CLASS_ATTR_START_RE.exec(masked)) !== null) {
    const valIdx = match.index + match[0].length;
    const ch = masked[valIdx];
    const groupTokens: ClassToken[] = [];
    const jsxTag = findEnclosingJsxTag(tagSpans, match.index);
    const groupLine = offsetToLine(lineStarts, match.index);
    if (ch === '"' || ch === "'") {
      const q = ch;
      let end = valIdx + 1;
      while (end < masked.length) {
        if (masked[end] === "\\" && end + 1 < masked.length) {
          end += 2;
          continue;
        }
        if (masked[end] === q) break;
        end += 1;
      }
      pushClassTokensFromChunk(
        masked.slice(valIdx + 1, end),
        valIdx + 1,
        lineStarts,
        groupTokens,
        cssVarRefs,
      );
      extractedRanges.push([valIdx, end + 1]);
    } else if (ch === "{") {
      const closeIdx = findMatchingDelimiter(masked, valIdx, "{", "}");
      if (closeIdx !== -1) {
        extractStringChunksFromExpr(
          masked,
          valIdx + 1,
          closeIdx,
          lineStarts,
          groupTokens,
          cssVarRefs,
        );
        extractedRanges.push([valIdx, closeIdx + 1]);
      }
    }
    if (groupTokens.length > 0) {
      classTokens.push(...groupTokens);
      classGroups.push({ tokens: groupTokens, line: groupLine, jsxTag });
    }
  }

  // 5. Extract class helper calls outside already-extracted className={...} blocks
  CLASS_HELPER_CALL_RE.lastIndex = 0;
  while ((match = CLASS_HELPER_CALL_RE.exec(masked)) !== null) {
    const openParen = match.index + match[0].length - 1;
    const closeParen = findMatchingDelimiter(masked, openParen, "(", ")");
    if (closeParen !== -1 && !overlapsExtracted(openParen, closeParen + 1)) {
      const groupTokens: ClassToken[] = [];
      extractStringChunksFromExpr(
        masked,
        openParen + 1,
        closeParen,
        lineStarts,
        groupTokens,
        cssVarRefs,
      );
      if (groupTokens.length > 0) {
        classTokens.push(...groupTokens);
        classGroups.push({
          tokens: groupTokens,
          line: offsetToLine(lineStarts, match.index),
          jsxTag: findEnclosingJsxTag(tagSpans, match.index),
        });
      }
      extractedRanges.push([openParen, closeParen + 1]);
    }
  }

  // 6. Extract JSX style={{ ... }} and HTML style="..."
  STYLE_JSX_START_RE.lastIndex = 0;
  while ((match = STYLE_JSX_START_RE.exec(masked)) !== null) {
    const innerBrace = match.index + match[0].length - 1;
    const closeInner = findMatchingDelimiter(masked, innerBrace, "{", "}");
    if (closeInner !== -1) {
      parseJsxStyleObject(
        masked.slice(innerBrace + 1, closeInner),
        innerBrace + 1,
        lineStarts,
        inlineStyles,
        cssVarRefs,
      );
    }
  }

  STYLE_HTML_ATTR_RE.lastIndex = 0;
  while ((match = STYLE_HTML_ATTR_RE.exec(masked)) !== null) {
    const raw = match[1] ?? match[2] ?? "";
    const quoteIdx = masked.indexOf(raw, match.index);
    parseHtmlStyleString(
      raw,
      quoteIdx !== -1 ? quoteIdx : match.index,
      lineStarts,
      inlineStyles,
      cssVarRefs,
    );
  }

  // 7. Extract reserved data-{color,type,motion}-* attributes
  DATA_ATTR_RE.lastIndex = 0;
  while ((match = DATA_ATTR_RE.exec(masked)) !== null) {
    const name = match[1]!;
    const value = match[2] ?? match[3] ?? match[4] ?? match[5] ?? null;
    dataAttributes.push({
      name,
      value,
      line: offsetToLine(lineStarts, match.index),
    });
  }

  // 8. Extract inline magic spring objects ({ type: "spring", stiffness: ... } or { stiffness: ..., damping: ... })
  const seenSpringLines = new Set<number>();
  INLINE_SPRING_KEY_RE.lastIndex = 0;
  while ((match = INLINE_SPRING_KEY_RE.exec(masked)) !== null) {
    // Walk backwards to nearest enclosing '{' within 240 chars
    let openBrace = -1;
    let depth = 0;
    const minScan = Math.max(0, match.index - 240);
    for (let i = match.index; i >= minScan; i--) {
      const c = masked[i]!;
      if (c === "}") depth += 1;
      else if (c === "{") {
        if (depth === 0) {
          openBrace = i;
          break;
        }
        depth -= 1;
      }
    }
    if (openBrace === -1) continue;
    const closeBrace = findMatchingDelimiter(masked, openBrace, "{", "}");
    if (closeBrace === -1 || closeBrace - openBrace > 320) continue;
    const snippet = masked.slice(openBrace, closeBrace + 1);
    const hasSpringType = /\btype\s*:\s*(?:"spring"|'spring')/.test(snippet);
    const hasStiffness = /\bstiffness\s*:\s*\d/.test(snippet);
    const hasDamping = /\bdamping\s*:\s*\d/.test(snippet);
    if ((hasSpringType && (hasStiffness || hasDamping)) || (hasStiffness && hasDamping)) {
      const line = offsetToLine(lineStarts, openBrace);
      if (!seenSpringLines.has(line)) {
        seenSpringLines.add(line);
        inlineSprings.push({ snippet: snippet.replace(/\s+/g, " ").trim(), line });
      }
    }
  }

  return {
    filePath,
    kind,
    cssLayers,
    cssDeclarations,
    classTokens,
    classGroups,
    rawSelectLines,
    motionConfigs,
    inlineStyles,
    dataAttributes,
    cssVarRefs,
    inlineSprings,
    ignoreDirectives,
    bareCode,
  };
}

/** Lexes any supported frontend file (`css`, `script`, or `markup`) in a single fast pass. */
export function lexFile(filePath: string, source: string): LexedFile {
  const kind = classifyFileKind(filePath);
  if (kind === "css") {
    const css = lexCss(source);
    return {
      filePath,
      kind,
      cssLayers: css.cssLayers,
      cssDeclarations: css.cssDeclarations,
      classTokens: [],
      classGroups: [],
      rawSelectLines: [],
      motionConfigs: [],
      inlineStyles: [],
      dataAttributes: [],
      cssVarRefs: css.cssVarRefs,
      inlineSprings: [],
      ignoreDirectives: css.ignoreDirectives,
      bareCode: "",
    };
  }
  if (kind === "script" || kind === "markup") {
    return lexMarkupScript(filePath, source, kind);
  }
  return {
    filePath,
    kind: "unknown",
    cssLayers: [],
    cssDeclarations: [],
    classTokens: [],
    classGroups: [],
    rawSelectLines: [],
    motionConfigs: [],
    inlineStyles: [],
    dataAttributes: [],
    cssVarRefs: [],
    inlineSprings: [],
    ignoreDirectives: [],
    bareCode: "",
  };
}
