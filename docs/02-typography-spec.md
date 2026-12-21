
**Document Type:** Production System Architecture, Compiler & Preset Conformance Specification

**Version:** 1.9 + Typeset Compiler v1.0 (Production Specification — Strict UI-vs-Prose Separation + Pure Web Platform Core + Host Loader / Pure Compiler Split + Single-Baseline `.woff2` SFNT Metric Calibration & `hostVar` / Google Fonts Provisioning + Safe Selector Quarantine Default / Opt-In `@scope` + Compact App Micro-Scale + N-Scope Role Isolation + Optional `typeset` Prose Compiler + Quarantined Unitless Script Safety + `type.contract.json` Sidecar + 100% Unbranded Consumer Contract)

**Target Audience:** Design Engineers, Frontend Architects, Design Systems Leads, Platform Engineers, AI Coding Agents

**Runtime Footprint:** 0 KB JavaScript (100% Pure W3C CSS Core Contract + Static `type.preload.json` Manifest)

**Distribution Model:** Strict Copy-Owned, 100% Unbranded Source Files via Open Static JSON Registry (`shadcn` `registry-item.json` Schema — Zero Runtime `node_modules` Dependencies)

> [!NOTE]
> **Typeset Compiler v1.0 Addendum:** `type.config.ts` now accepts an optional `typeset` block compiled by `compileTypeset()` into quarantined `styles/typeset.css` (imported in `@layer type.base`, before `type.generated.css`). It replaces `@tailwindcss/typography`, consumes `--type-font-*`, semantic color tokens, `--surface-radius-*`, and `--motion-*` timings, and isolates embedded interactive UI islands via `:not([data-type-resume], [data-type-resume] *)`. When `typeset` is omitted, zero bytes are emitted.
>
> **Authoring Convention (`eyebrow`):** Use normal-case `sans` (`transform: "none"`) for `eyebrow` / section labels rather than forced uppercase monospace so UI rhythm stays calm across app, docs, and landing scopes.

## 0. Project Context, Architectural Boundaries & Explicit Non-Goals

### 0.1 Core Problem Statement

Typography is the fastest-drifting layer in modern frontend repositories. Even disciplined teams accumulate scattered `text-sm`, `text-[15px]`, `leading-[1.35]`, and `tracking-tight` classes across components, mismatched heading levels that sacrifice accessible HTML outlines for visual sizing, jarring font-swap Cumulative Layout Shift (CLS), mobile Safari focus auto-zoom on compact inputs, broken long-form Markdown prose rendering, crushed paragraph leading in localized builds, and clipped descenders in truncated headings.

This specification extracts Application and Marketing UI Typography into a standalone, framework-agnostic **Two-Phase Compiler Contract**:

- **Authoring Time (Unrestricted Craft):** Zero artificial limits while sculpting—unlimited custom font slots (`sans`, `mono`, `display`, `serif`, `editorial`), self-hosted `.woff2` binary metric calibration, framework `hostVar` bridging (`next/font/google`), or external stylesheet stacks, semantic UI HTML tag defaults, a standardized compact app micro-scale, unlimited custom `data-type-role` definitions, `svi`/`cqi` fluid scaling, fractal `extends` inheritance (`Global → Group → Sub-Group → App`), and multi-surface scopes (`app` vs. `landing`).
- **Consumption Time (Sealed Determinism):** Once compiled, font metrics, fluid curves, prose quarantine boundaries, 16-property atomic role resets, script/device safety, and checker metadata freeze into lightweight, copy-owned, unbranded files (`type.generated.css`, `type.preload.json`, `type.contract.json`, and optional `type.tailwind.css`; v1 drops `*.generated.d.ts`). Developers and AI agents style interface text strictly through semantic HTML tags and registered `data-type-role` tokens—never scattering ad-hoc `font-size`, `line-height`, or `letter-spacing` utilities.

### 0.2 Universal Public Standard, Unbranded Consumer Code & Compiler Delivery

- **Universal Public Standard (Zero Brand Lock-In):** The declarative schema, browser-isomorphic pure-TS compiler (`compileType`), compiled W3C CSS contract, and zero-drift governance loop are a universal public standard for any developer or organization on any web stack. Every file installed into a consumer repository is **100% unbranded** (`design-system/type.config.ts`, `styles/type/*`, `~/scripts/check-design-contract.mjs`, `~/.agents/skills/typography/SKILL.md`). Third-party branding appears only as the optional external registry/CLI origin (`https://r.satisium.com/ds/*` / `npx satisium`)—never inside the consumer's source tree or `package.json` (and the registry never ships `~/AGENTS.md`).
- **Pure Web Platform CSS Core (Zero Host-Framework Coupling):** Core `type.generated.css` emits strictly W3C standard CSS (`@layer type.base, type.role, type.safety;`, `@font-face` metric overrides, fluid `clamp()`, prose quarantine, atomic role resets, and safety floors). It contains zero Tailwind directives (`@theme inline`) and zero host-framework layer names—running natively in plain HTML, CSS Modules, Astro, Svelte, Vue, React, and Web Components. Framework font mappings emit strictly into opt-in adapters such as `type.tailwind.css`.
- **Two Zero-Runtime-Dependency Consumption Modes:**
    1. **Static-Only / Registry Consumer Mode:** Installs strictly compiled outputs (`type.generated.css`, `type.preload.json`, `type.contract.json`, opt-in `type.tailwind.css`, `SKILL.md`, and universal `~/scripts/check-design-contract.mjs`). Zero local compiler, zero config file, zero npm dependencies. Users customize visually in browser Studios and hot-swap via static `/ds/*.json` registry snapshots (`https://r.satisium.com/ds/{name}.json`).
    2. **Local Authoring Mode:** Adds `design-system/type.config.ts` (typed optionally via `@satisium/design-core` in `devDependencies` or plain `satisfies` / JSDoc), compiled locally via one-shot `npx satisium build` / `dev` (invoking `packages/cli` + `packages/core` Host Loader via pure-JS `jiti`). In both workflows, production `dependencies` carry **zero** design-system runtime packages.
- **Visual Authoring Studios Are Optional Helper UIs:** Browser-based typography studios import the exact same pure-TypeScript `compileType()` package client-side (never maintaining a diverging copy) to inspect `.woff2` fallback overlays, fluid clamps, optical cap-height trim, and quarantine boundaries before exporting universal copy-owned files or static registry snapshots.

### 0.3 Authoring-Time Presets vs. Runtime Scopes

- **Typography Presets (Authoring-Time Identity):** A pure declarative base pack (`type.preset.json` / `https://r.satisium.com/ds/preset-{name}.json`) defining font slots, UI tag scales, compact app micro-roles, and optical trim at authoring time. Swapping a preset replaces `type.generated.css`, `type.preload.json`, `type.contract.json`, and optional `type.tailwind.css` with zero edits to component JSX.
- **Typography Scopes (`data-type-scope`):** Distinct typographic personalities within one codebase—such as tight, utilitarian `app` dashboards alongside fluid, expressive `landing` pages—capable of nesting inside one another with zero exclusive-role leakage.

### 0.4 Explicit Non-Goals

- Styling Long-Form Markdown / Editorial Prose: Prose typography (article rhythm, heading margins, nested lists, blockquotes, fenced code blocks, callouts, editorial tables) is explicitly out of scope and delegated to a dedicated Markdown prose stylesheet (such as `.typeset`).
- Baking host-framework directives (`@theme inline`) or host layer names (`theme`, `components`, `utilities`) into core `type.generated.css`.
- Shipping runtime JavaScript ResizeObservers, font-loading polyfills, or client-side fluid math scripts.
- Generating semantic color, surface border, or spacing/layout rules inside typography roles (all roles stay strictly typographic plus `margin-block: 0` reset).
- Inlining binary `.woff2` font files inside static `registry-item.json` payloads (public presets use `hostVar` / Google Fonts or user-hosted `.woff2` files).

## 1. Architectural Separation: Why UI Typography and Markdown Prose Must Stay Separate

Combining application UI typography and long-form Markdown prose into a single styling engine is one of the most common failure modes in frontend design systems. Although both render text using the same fonts and colors, they obey opposite typographic and layout physics:

| **Dimension** | **Application & Marketing UI (type.generated.css)** | **Long-Form Markdown & Editorial Prose (e.g., .typeset)** |
| --- | --- | --- |
| **Vertical Spacing** | Zero built-in margins (`margin-block: 0`). Layout containers (Flexbox, CSS Grid, `gap-*`) own all spacing between UI elements. | Document flow rhythm. Headings, paragraphs, lists, and blockquotes rely on asymmetric `margin-top` / `margin-bottom` cadence to establish reading hierarchy. |
| **Vertical Alignment & Trim** | Optical cap-height trimming (`text-box-trim`). Badges, buttons, KPIs, and single-line headings trim half-leading so text centers optically inside boxes. | Natural line-box rhythm. Prose never trims cap/baseline height across flowing paragraphs, footnotes, superscripts, or wrapped citations. |
| **Measure & Leading** | Tight, scan-optimized leading (`1.0`–`1.45` on titles/chrome); width is dictated by cards, sidebars, and columns. | Reading-optimized leading (`1.6`–`1.8`) and horizontal measure constraints (`~60ch`–`72ch`) for sustained comprehension. |
| **HTML Element Semantics** | `<ul>`, `<ol>`, and `<li>` are predominantly navigation bars, tabs, dropdown menus, and command lists—never prose bullet lists. `<blockquote>` and `<pre>` rarely appear outside prose. | `<ul>`, `<ol>`, `<li>`, `<blockquote>`, `<pre>`, `<hr>`, `<table>`, and `<figure>` are first-class document primitives requiring markers, indents, borders, and scroll containers. |
| **Control Model** | Semantic UI tags (`h1`–`h6`, `p`, `small`, `code`, form controls) plus explicit `data-type-role` tokens. | Unclassed raw HTML emitted by Markdown / MDX compilers inside a single wrapper container (`.typeset`). |

### The Clean Two-Engine Handoff Contract

Rather than polluting the UI Typography Engine with editorial tags (`ul`, `ol`, `li`, `pre`, `blockquote`) or forcing Markdown authors to annotate every paragraph with `data-type-role`, v1.9 enforces a zero-bleed boundary between the two systems:

1. **Zero UI Tag Bleed Into Prose (Quarantine):** `type.config.ts` declares `quarantine: [".typeset"]` (extensible to any prose wrapper such as `.prose`). Every tag-level rule in both `@layer type.base` and `@layer type.safety` shuts off automatically inside quarantined containers—ensuring UI margins, fluid clamps, and safety overrides never corrupt Markdown prose rhythm.
2. **Zero Prose Tag Bleed Into UI (Lean Tier 1 Floor):** The mandatory UI Tier 1 tag floor includes strictly UI-native text tags (`h1`–`h6`, `p`, `small`, `code`) and form controls (`input`, `select`, `textarea`). Editorial elements (`ul`, `ol`, `li`, `pre`, `blockquote`) are excluded from the UI floor so navigation menus and component lists stay clean, leaving prose stylesheets in full ownership of document elements. *(Teams that genuinely need global UI styling on an extra tag can still opt into it explicitly in `type.config.ts`.)*
3. **Shared Foundation Plumbing (No Duplicate Fonts or Themes):** Because `type.generated.css` publishes font stacks on `:root` (`-type-font-sans`, `-type-font-mono`, `-type-font-display`, etc.) and the Color socket publishes semantic color variables (`-foreground`, `-muted-foreground`, `-border`, `-muted`), `.typeset` simply consumes those CSS custom properties. Markdown articles automatically inherit the project's calibrated fonts and `1..N` color modes with zero duplicate `@font-face` declarations.
4. **Embedded UI Widget Restoration (`[data-type-resume]`):** When an interactive UI component (such as a live preview card, newsletter form, or pricing widget) is embedded inside a `.typeset` Markdown document, adding `data-type-resume` to the widget wrapper cleanly restores UI typography inside that subtree without disturbing the surrounding article.

## 2. Failure Modes Resolved by v1.9

1. **Prose-vs-UI Tag Collisions & Safety Clobbering:** Removes `ul`, `ol`, `li`, `pre`, and `blockquote` from the mandatory UI Tier 1 floor and applies the `.typeset` / `[data-type-ignore]` quarantine consistently across both `@layer type.base` and `@layer type.safety`. A localized Markdown article (`<article class="typeset" lang="ja">`) retains its own `1.75`–`1.8` prose leading rather than having UI safety rules crush it to `1.5`.
2. **The Utility-Scale Drift & Heading-Outline Trap:** Eliminates scattered `text-sm`, `leading-tight`, and `tracking-tight` classes while allowing an accessible `<h2>` to adopt any visual role (`<h2 data-type-role="eyebrow">`) via a deterministic 16-property atomic reset.
3. **Dense SaaS App Role Explosion:** Ships a standardized 7-role Compact App Micro-Scale (`title-sm`, `body-sm`, `body-xs`, `mono-sm`, `label`, `caption`, `eyebrow`) inside the default app preset—delivering immediate dashboard ergonomics and 1:1 external component porting without reopening arbitrary `text-*` drift.
4. **Inaccurate Multi-Font Metric Sharing & Font-Swap CLS (v1.9 Calibration Fix):** Replaces shared multi-font fallback declarations (where `Arial`, `Segoe UI`, and `Roboto` have conflicting advance widths under a single `size-adjust`) with **single-baseline per-generic calibration** (`Arial` for sans, `Times New Roman` for serif, `Courier New` for mono—matching `next/font` industry practice), parsed directly from self-hosted `.woff2` SFNT binary tables (`head`, `hhea`, `OS/2`) per weight/style alongside a static `type.preload.json` manifest.
5. **Mobile URL-Bar Jitter & WCAG 1.4.4 Zoom Failures:** Replaces unstable `vw` units with `svi` (Small Viewport Inline) and enforces a positive `rem` intercept in `clamp()`, flagging fluid ratios exceeding `2.5×` at compile time so text scales reliably to 200% browser zoom.
6. **Catastrophic `@scope` Breakage on Older Browsers (Safe Universal Default):** Unlike `text-box-trim`, CSS `@scope` fails non-gracefully—unsupported browsers (Safari 17.3 and earlier, older corporate WebViews, headless PDF renderers) drop entire `@scope` blocks and lose all tag styling. v1.9 defaults to universally compatible standard selectors (`scopeMode: "selectors"`), keeping resumable `@scope` donuts as an explicit opt-in (`scopeMode: "scope"`) for modern-only targets.
7. **Weak `[data-type-resume]` Specificity Against `.typeset` Rules:** Emits `[data-type-resume] h1` at real `(0,1,1)` specificity (never wrapped in `:where()`), matching or beating earlier `.typeset` prose rules by source order when restoring embedded interactive widgets.
8. **N-Scope Exclusive Role Leakage:** Uses generalized N-scope `revert-layer` neutralization (`[data-type-scope]:not([data-type-scope="<owner>"])`) and `(0,4,0)` re-enable selectors in `scopeMode: "selectors"` (and exact donut boundaries in `scopeMode: "scope"`), preventing leakage even when repositories define three or more scopes (`app`, `landing`, `docs`).
9. **Crushed Paragraph Leading, Broken Localized Controls & Nested Language Overrides:** Tracks unitless `-_type-leading` on configured UI text tags and roles, applying unitless `line-height: max(var(--_type-leading, 1.5), var(--type-leading-min))` strictly to quarantined UI text tags and `[data-type-role]` (never ), and evaluates `:lang(...)` directly on target elements so nested `<span lang="en" data-type-role="eyebrow">` inside `<html lang="ja">` preserves English casing.
10. **Clipped Descenders on Single-Line & Multi-Line Clamped Text:** Automatically disables `text-box-trim` on `:where(.truncate, [class*="line-clamp-"], [data-type-truncate])` inside `@layer type.safety` so `overflow: hidden; text-overflow: ellipsis` and `webkit-line-clamp` never slice descenders (`g`, `j`, `p`, `y`).
11. **iOS Safari Input Auto-Zoom & Browser-Pure Compiler Isolation:** Enforces `font-size: max(1rem, var(--type-input-size))` on coarse-pointer form controls (including controls inside `[data-type-resume]`); splits Host Loader (`fs`, `.woff2` buffer reading, injectable Brotli decompressor) from pure synchronous `compileType(resolvedChain, fontBuffers, decompressWoff2)`; and emits `type.contract.json` so `scripts/check-design-contract.mjs` reads scope paths and roles in `<2ms` without parsing TypeScript.

## 3. Two-Phase Compiler Pipeline, Host/Core Split & Merge Precedence

To guarantee **100% browser isomorphism** (zero Node `fs` or `zlib` imports inside `packages/core`) while supporting fractal `extends` chains, named presets, and binary `.woff2` metric extraction, the pipeline is formally split into two stages:

### Stage A — Host Loader (`npx satisium build` / `packages/cli` + `packages/core` Host Loader / Browser Studio)

1. **Config Execution & Chain Resolution:** Executes `design-system/type.config.ts` using bundled pure-JS **`jiti`** invoked by `npx satisium build` (`packages/cli` + `packages/core` Host Loader)—working identically across Node `22+`, CommonJS and ESM repositories, and extensionless relative imports with zero consumer `tsx` or `ts-node` dependencies—resolving `preset` and `extends` chains into an ordered array of plain objects (`ResolvedTypeChain`: `[preset?, ...ancestors, local]`).
2. **Binary Font Buffer & Brotli Decompressor Injection:**
    - **Node CLI (`npx satisium build`):** Reads referenced `.woff2` files into `Map<string, Uint8Array>` (`fontBuffers`) and passes Node's built-in `zlib.brotliDecompressSync` as `decompressWoff2`.
    - **Browser Studios:** Supplies user-dropped or fetched `.woff2` `Uint8Array` buffers and a lightweight WASM Brotli decompressor as `decompressWoff2`.

### Stage B — Pure Stateless Compiler (`compileType(resolvedChain, fontBuffers?, decompressWoff2?)`)

Accepts strictly plain objects, optional binary buffers, and an injectable decompressor (zero `fs`, zero `fetch`, zero React) and executes **6 deterministic stages**:

1. **4-Pass Deterministic Merge:** Resolves `preset` → `extends` chain → local `type.config.ts` → `scopes` per leaf key.
2. **Tier 1 Completeness Validation:** Verifies `sans` and `mono` font slots, mandatory UI tags (`h1`–`h6`, `p`, `small`, `code`, `input`/`select`/`textarea`), and the 7-role Compact App Micro-Scale (`title-sm`, `body-sm`, `body-xs`, `mono-sm`, `label`, `caption`, `eyebrow`).
3. **Font Provisioning & Single-Baseline SFNT Calibration:** Parses `.woff2` SFNT binary tables (`head.unitsPerEm`, `hhea.ascender/descender/lineGap`, `OS/2.xAvgCharWidth`) to compute mathematically exact `size-adjust`, `ascent-override`, `descent-override`, and `line-gap-override` against the single baseline local fallback (`Arial`, `Times New Roman`, or `Courier New`) per weight/style, wires `hostVar` bridges with zero duplicate `@font-face` rules, or emits external stylesheet stacks cleanly.
4. **Zoom-Safe Fluid Calculation & Diagnostics:** Compiles fluid sizes into `clamp(minRem, calc(interceptRem + slope * 1svi), maxRem)` (or `1cqi`), emitting non-blocking WCAG 1.4.4 zoom diagnostics whenever `max / min > 2.5` or `interceptRem <= 0`.
5. **Pure W3C CSS Core, Preloads & Sidecar Emission:** Applies Dead-Variable Elimination, Complete Scope Emission, 16-Property Atomic Role Resets, Generalized N-Scope Exclusive Role Neutralization, Quarantined Safety Floors, Manifest header generation, `type.preload.json`, and `type.contract.json` (v1 drops `*.generated.d.ts` emission).
6. **Pluggable Adapter Execution:** Runs enabled `TypeAdapter` emitters (e.g., `tailwindV4` → `type.tailwind.css`, or future W3C DTCG JSON / native adapters) against `ResolvedTypeIR` and returns an immutable Virtual File Map (`Record<FilePath, FileContent>`).

### Copy-Owned Runtime Artifacts (0 KB JS, 100% Unbranded)

- `styles/type/type.generated.css` — At-most-20-line Manifest header + calibrated `@font-face` fallbacks + pure W3C CSS (`@layer type.base, type.role, type.safety;`).
- `styles/type/type.preload.json` — Critical `.woff2` `<link rel="preload">` descriptor array consumed by `<head>`.
- `styles/type/type.contract.json` — Compact machine-readable sidecar (`contractVersion: 1`, `specVersion: "1.9"`, `scopes`, `scopePaths`, `exclusiveRoles`, `quarantine`, `tailwindV4Enabled`, `ignorePaths`) consumed by `~/scripts/check-design-contract.mjs`.
- `styles/type/type.tailwind.css` — *(Opt-in adapter only)* Tailwind v4 `@theme inline` font-family mappings (`-font-sans`, `-font-mono`, `-font-display`, etc.).
- `~/.agents/skills/typography/SKILL.md` — Static zero-duplication AI judgment & lookup rule.
- `~/scripts/check-design-contract.mjs` — Identical universal zero-dep tokenizer script shared across all sockets, wired into `verify:design:fast` and CI `verify:design`.

*(Note on Split-Target directory layout: Static `registry-item.json` items under `https://r.satisium.com/ds/{name}.json` omit `~/` for `styles/type/*` so `shadcn` resolves relative to `src/styles/type/*` or `styles/type/*`—never hardcoding `~/src/`. Root tooling and AI skills use explicit `~/` targets (`~/scripts/check-design-contract.mjs`, `~/.agents/skills/typography/SKILL.md`), never shipping `~/AGENTS.md`.)*

## 4. Technical Specification: The Six-Layer UI Typography Contract

### 4.1 Layer 1 — Unlimited Font Slots & Three Clean Provisioning Modes

`sans` and `mono` form the Tier 1 baseline slots required for drop-in preset compatibility and shared prose consumption (`--type-font-sans`, `--type-font-mono`). Above that floor, authors can register any number of custom slots (`display`, `serif`, `editorial`, `code`) using any of three provisioning modes:

- **Mode A — Self-Hosted `.woff2` Binaries (`files`) — Maximum CLS Protection:**
    - Supports static faces or variable weight axes (`weight: "100 900"`), optional CDN prefix (`fontBaseUrl`), and `font-display: swap` (or `optional`).
    - Inspects `.woff2` binary tables at compile time and emits **one mathematically calibrated fallback `@font-face` per face** against a single universal baseline fallback matched to its generic family (`fallbackBase`: `"arial"` for sans, `"times-new-roman"` for serif, `"courier-new"` for mono—defaulting automatically from the slot's fallback generic). Using one single baseline fallback avoids advance-width drift between mismatched local fonts while delivering exact `size-adjust`, `ascent-override`, `descent-override`, and `line-gap-override` parity (matching `next/font` industry practice).
    - Every font face marked `preload: true` emits a clean `<link rel="preload">` descriptor entry into `type.preload.json`.
- **Mode B — Host Framework Variable Bridge (`hostVar`) — Recommended for `next/font/google` & Astro Fonts:**
    - When `next/font/google` (or Astro / Nuxt / SvelteKit font loaders) downloads, self-hosts, and optimizes Google Fonts at build time and exposes a CSS custom property on `<html>` (e.g., `-font-geist-mono` or `-font-inter`), declaring `{ hostVar: "--font-geist-mono", fallback: "ui-monospace, monospace" }` binds `-type-font-<slot>: var(--font-geist-mono), ui-monospace, monospace;` with **zero duplicate `@font-face` rules** and **zero duplicate preload entries**.
- **Mode C — External Stylesheet Stack (`external: true` — Plain HTML Google Fonts `<link>`):**
    - For plain HTML or Vite apps loading Google Fonts via `<link rel="stylesheet" href="https://fonts.googleapis.com/css2?...">`, declaring `{ family: "Plus Jakarta Sans", external: true, fallback: "system-ui, sans-serif" }` emits `-type-font-<slot>: "Plus Jakarta Sans", system-ui, sans-serif;` without inventing guessed `.woff2` URLs or preload entries. *(Trade-off: external CSS stylesheets do not expose raw `.woff2` bytes to the binary SFNT parser; teams targeting strict zero-CLS should prefer Mode A or Mode B.)*

### 4.2 Layer 2 — Lean UI Tag Floor, Compact App Micro-Scale & 16-Property Atomic Role Reset

#### Tier 1 Mandatory UI Tag Floor (`@layer type.base`)

Strictly UI-native semantic HTML elements style automatically outside quarantined prose containers:

- **Headings:** `h1`, `h2`, `h3`, `h4`, `h5`, `h6`
- **Interface Copy & Inline Code:** `p`, `small`, `code`
- **Form Controls:** `input`, `select`, `textarea`

*(Editorial tags—`ul`, `ol`, `li`, `pre`, `blockquote`, `table`—are intentionally excluded from the Tier 1 UI floor so navigation menus and component lists stay clean and dedicated `.typeset` prose stylesheets hold exclusive ownership of Markdown document structure.)*

#### Standardized Compact App Micro-Scale (`@layer type.role`)

To prevent role explosion in dense web applications and streamline porting external UI primitives, the default `app` preset includes a clean, minimal 7-role UI micro-scale alongside unlimited custom and scope-exclusive roles:

| **Standard Role (data-type-role)** | **Intended UI Usage** | **Default Spec (app Baseline)** |
| --- | --- | --- |
| **`title-sm`** | Card headers, dialog titles, compact panel headings | `1rem` (`16px`), `600`, leading `1.25`, tracking `-0.015em` |
| **`body-sm`** | Dense UI controls, table cells, secondary descriptions | `0.875rem` (`14px`), `400`, leading `1.45` |
| **`body-xs`** | Badges, compact metadata, helper hints | `0.75rem` (`12px`), `400`, leading `1.4` |
| **`mono-sm`** | Inline technical IDs, API keys, shortcut badges | `mono`, `0.8125rem` (`13px`), `400`, leading `1.4`, `tabular-nums` |
| **`label`** | Form field labels, tab labels, nav items | `0.875rem` (`14px`), `500`, leading `1.2`, optical trim |
| **`caption`** | Timestamps, footnotes, chart legends | `0.75rem` (`12px`), `400`, leading `1.4` |
| **`eyebrow`** | Section kickers, uppercase category tags | `mono`, `0.75rem` (`12px`), `500`, `uppercase`, tracking `0.08em`, trim |

#### The 16-Property Atomic Role Reset (Mandatory Invariant)

Every `[data-type-role="<name>"]` rule in `@layer type.role` explicitly declares all **16 typographic and vertical margin properties** (plus the internal unitless `--_type-leading` tracker) so applying a role to any HTML tag (`<h2 data-type-role="eyebrow">`, `<span data-type-role="title-sm">`) produces identical rendering with zero bleed from the underlying element:

1. `font-family`
2. `font-size`
3. `font-weight`
4. `font-style`
5. `font-stretch`
6. `font-optical-sizing`
7. `font-variant-numeric`
8. `font-feature-settings`
9. `line-height` (paired with unitless `-_type-leading`)
10. `letter-spacing`
11. `text-transform`
12. `text-decoration`
13. `text-wrap`
14. `text-box-trim`
15. `text-box-edge`
16. `margin-block`

### 4.3 Layer 3 — Zoom-Safe Fluid Scaling (`svi` / `cqi`) & Optical Cap-Height Trim

Fluid sizes compile strictly to zoom-safe linear clamps over viewport range $[V_{\min}, V_{\max}]$ (default `375px` to `1280px`, converted to `rem` at `16px` base):

$$\text{slope} = \frac{S_{\max} - S_{\min}}{V_{\max} - V_{\min}}, \qquad \text{intercept} = S_{\min} - (\text{slope} \times V_{\min})$$

$$\text{font-size: clamp}\!\left(S_{\min}\text{rem},\; \text{calc}(\text{intercept}\text{rem} + (\text{slope} \times 100)\text{svi}),\; S_{\max}\text{rem}\right)$$

- **`svi` Default:** Uses Small Viewport Inline units to prevent vertical layout jumps when mobile browser toolbars expand or collapse.
- **Opt-In Container Fluidity (`fluidUnit: "cqi"`):** Emits `[data-type-container] { container-type: inline-size; }` and compiles `1cqi` slopes for cards, widgets, and resizable panels that scale relative to their own container width.
- **WCAG 1.4.4 Compile-Time Audit:** Non-blocking diagnostics warn whenever $S_{\max} / S_{\min} > 2.5$ or $\text{intercept} \le 0$, guaranteeing 200% browser text-zoom compliance.
- **Optical Cap-Height Trim (`trim: true`):** Emits `text-box-trim: trim-both; text-box-edge: cap alphabetic;` as a progressive enhancement (Baseline 2026 Newly Available across Chrome 133+, Edge 133+, Safari 18.2+, Firefox 154+)—removing invisible half-leading space above cap height and below baseline so badges, labels, buttons, and display headings center optically.

### 4.4 Layer 4 — Safe Selector Quarantine Default, Opt-In `@scope` & N-Scope Isolation

#### Safe Default (`scopeMode: "selectors"`) vs. Opt-In Resumable `@scope` (`scopeMode: "scope"`)

| **Emission Mode** | **Browser Compatibility** | **Prose Quarantine & Scope Nesting** | **When to Use** |
| --- | --- | --- | --- |
| **`"selectors"` (Default)** | **Universal Baseline** (Chrome 99+, Safari 15.4+, Firefox 97+, older WebViews, PDF generators). `:where()`, complex `:not()`, and `revert-layer` are Baseline Widely Available. | Quarantines `.typeset` / `[data-type-ignore]` via `:where(tag:not(.typeset *, [data-type-ignore] *))` and restores embedded widgets via `[data-type-resume] tag` at real `(0,1,1)` specificity. Neutralizes foreign exclusive roles across N nested scopes via generalized `[data-type-scope]:not([data-type-scope="<owner>"])` 16-property `revert-layer` rules, cleanly supporting 1-level and 2-level nesting across arbitrary scope counts. | **Default for all production apps, SaaS, and shareable presets.** |
| **`"scope"` (Opt-In)** | Modern Baseline 2026+ only (Chrome 118+, Safari 17.4+, Firefox 146+). Unsupported browsers ignore `@scope` blocks entirely. | Resumable donut `@scope (:root, [data-type-resume]) to (.typeset, [data-type-ignore])` and `@scope ([data-type-scope="<owner>"]) to ([data-type-scope]:not([data-type-scope="<owner>"]))` handle arbitrary N-level alternating prose/app and scope nesting natively. | Opt-in strictly for greenfield apps targeting modern browsers only. |

**Prose Stylesheet Layering Rule (`scopeMode: "selectors"`):** Dedicated Markdown prose stylesheets (such as `.typeset`) MUST either sit inside `@layer base` or `@layer type.base` imported *before* `type.generated.css`, or exclude `[data-type-resume] *` from their selectors, so `[data-type-resume] h1` `(0,1,1)` cleanly restores UI typography on interactive widgets inside prose.

**Multi-Scope Zero-Bleed Invariants:**

1. **Dead-Variable Elimination:** Invariant font stacks and scale tokens emit once on `:root`.
2. **Complete Scope Emission:** Every `[data-type-scope="<name>"]` block emits 100% of surviving varying scope tokens so nested previews inherit zero stale tag variables.
3. **N-Scope Exclusive Role Isolation:** Scope-exclusive roles (`kpi` in `app`, `heroDisplay` in `landing`) only resolve inside their owning scope and explicitly revert all 16 typographic properties plus `-_type-leading` via `revert-layer` inside every foreign scope (or terminate at donut boundaries in `scopeMode: "scope"`).
4. **Collision-Free Namespace:** All attributes live strictly under `data-type-scope`, `data-type-role`, `data-type-container`, `data-type-ugc`, `data-type-ignore`, `data-type-resume`, and `data-type-truncate`.

### 4.5 Layer 5 — Quarantined Mobile, Language-Aware Script, UGC & Truncation Safety (`@layer type.safety`)

Lives strictly above `type.base`, `type.role`, and `components` with zero `!important`, obeying the exact same `.typeset` / `[data-type-ignore]` quarantine boundary as `@layer type.base`:

1. **Coarse-Pointer iOS Zoom Guard (Includes Resumed Widgets):**CSS
    
    # 
    
    ```
    @media (pointer: coarse) {
      :where(input, select, textarea):not(.typeset *, [data-type-ignore] *),
      [data-type-resume] :is(input, select, textarea) {
        font-size: max(1rem, var(--type-input-size, 1rem));
      }
    }
    ```
    
2. **Language-Aware Non-Latin Script & UGC Protection (Quarantined & Unitless):**
    - **Optical Trim Neutralization:** `:where(:lang(ar, fa, he, hi, bn, ta, te, kn, ml, th, ja, zh, ko))` (using native CSS `:lang()` inheritance so nested `<span lang="en">` stays unaffected) plus `[data-type-ugc], [data-type-ugc] *` set `text-box-trim: none; text-box-edge: auto;` so tall diacritics, vowel marks, and CJK ideographs never clip.
    - **Quarantined Text-Only Unitless Leading Floor:** Applies unitless `line-height: max(var(--_type-leading, 1.5), var(--type-leading-min))` strictly to quarantined UI text tags (`h1`–`h6`, `p`, `small`, `code`), `[data-type-resume]` UI text tags, and `[data-type-role]`—never  and never elements inside `.typeset` prose. Body paragraphs with `1.6` leading preserve `1.6`, tight `1.12` headings lift safely to `1.5`, `.typeset` Japanese prose keeps its own `1.8` reading rhythm untouched, and localized UI buttons/icons remain vertically centered.
    - **Caseless Script Transform Guard & UGC Wrapping:** Sets `text-transform: none` on UI text tags and `[data-type-role]` matching `:lang(...)` (respecting inner `lang="en"` overrides) and applies `overflow-wrap: anywhere` to `[data-type-ugc]`.
3. **Single-Line & Multi-Line Truncation Descender Guard:**
    - `:where(.truncate, [class*="line-clamp-"], [data-type-truncate]) { text-box-trim: none; text-box-edge: auto; }` ensures `overflow: hidden; text-overflow: ellipsis` and multi-line clamps never slice descenders (`g`, `j`, `p`, `y`) off trimmed headings or labels.

### 4.6 Layer 6 — Opt-In Format Adapters (`type.tailwind.css`) & Preset Conformance

- **Pluggable Format Adapters (`adapters` — pure functions `(ir: ResolvedTypeIR, opts) => VirtualFileMap`):** When `adapters.tailwindV4` is enabled, the compiler emits a separate `src/styles/type/type.tailwind.css` mapping every configured font slot inside `@theme inline` (`-font-sans: var(--type-font-sans);`, `-font-mono: var(--type-font-mono);`, `-font-display: var(--type-font-display);`) while keeping `type.generated.css` 100% pure W3C CSS. Additional format adapters (such as W3C DTCG JSON `type.tokens.json`) plug into `packages/core/src/type/adapters/` without altering core CSS emission.
- **Preset Conformance (`type.preset.json`):** A shareable preset is strictly pure declarative JSON (zero executable user code, zero inlined `.woff2` binaries) declaring `sans` and `mono` slots, complete Tier 1 UI tag defaults (`h1`–`h6`, `p`, `small`, `code`, form controls), the 7-role Compact App Micro-Scale (`title-sm`, `body-sm`, `body-xs`, `mono-sm`, `label`, `caption`, `eyebrow`), valid WCAG 1.4.4 fluid ratios, and calibrated fallback metrics (or `hostVar` / Google Fonts definitions). Commercial fonts in marketplace packs are declared as `"Bring Your Own License"` placeholders with pre-calibrated fallback metrics—never redistributed illegally.

## 5. Reference Input & Compiled Outputs

### 5.1 Reference Input (`design-system/type.config.ts` — 100% Unbranded, Pure-JS `jiti` Loaded)

TypeScript

# 

```
import type { TypeConfig } from "@satisium/design-core"; // Optional devDependency type-only import (zero runtime deps)

export default {
  preset: "neo-grotesk",           // Merge order: preset -> extends -> local -> scopes
  // extends: "../org-type.config.ts",
  target: "react",                 // "react" | "vue" | "svelte" | "astro" | "solid" | "html"
  scopeMode: "selectors",          // "selectors" (safe universal default) | "scope" (opt-in @scope)
  baseScope: "app",
  quarantine: [".typeset"],        // Hands Markdown prose to dedicated .typeset; resumed via [data-type-resume]
  fluidRangePx: [375, 1280],
  leadingMinNonLatin: 1.5,
  adapters: {
    tailwindV4: true,              // Emits separate `type.tailwind.css`
  },

  /* Unlimited Font Slots: Mode A (.woff2 binary calibration), Mode B (hostVar), or Mode C (external) */
  fonts: {
    sans: {
      family: "Inter Variable",
      files: [{ src: "/fonts/inter-var.woff2", weight: "100 900", style: "normal" }],
      fallbackBase: "arial",       // Single calibrated baseline per generic ("arial" | "times-new-roman" | "courier-new")
      preload: true,
      fallback: "system-ui, -apple-system, sans-serif",
    },
    display: {
      family: "Instrument Serif",
      files: [{ src: "/fonts/instrument-serif.woff2", weight: "400", style: "normal" }],
      fallbackBase: "times-new-roman",
      preload: false,
      fallback: "Georgia, serif",
    },
    mono: {
      hostVar: "--font-geist-mono", // Zero-duplicate bridge for next/font/google or Astro Fonts
      fallback: "ui-monospace, SFMono-Regular, Menlo, monospace",
    },
  },

  /* Tier 1 Mandatory UI Tag Floor (Editorial tags ul/ol/li/pre/blockquote owned by .typeset) */
  tags: {
    h1:    { font: "sans", size: { min: 1.75, max: 2.25, unit: "svi" }, leading: 1.12, weight: 600, tracking: "-0.025em", wrap: "balance", trim: true },
    h2:    { font: "sans", size: { min: 1.375, max: 1.625, unit: "svi" }, leading: 1.2, weight: 600, tracking: "-0.02em", wrap: "balance", trim: true },
    h3:    { font: "sans", size: 1.125, leading: 1.25, weight: 600, tracking: "-0.015em", wrap: "balance" },
    h4:    { font: "sans", size: 1.0, leading: 1.3, weight: 600, tracking: "-0.01em", wrap: "balance" },
    h5:    { font: "sans", size: 0.9375, leading: 1.35, weight: 600 },
    h6:    { font: "sans", size: 0.875, leading: 1.4, weight: 600 },
    p:     { font: "sans", size: 0.9375, leading: 1.6, weight: 400, wrap: "pretty" },
    small: { font: "sans", size: 0.75, leading: 1.4, weight: 400 },
    code:  { font: "mono", size: 0.875, leading: 1.5, weight: 400 },
    input: { font: "sans", size: 0.875, leading: 1.4, iosZoomSafe: true },
  },

  /* Shared Semantic Roles (Standardized 7-Role Compact App Micro-Scale) */
  roles: {
    "title-sm": { font: "sans", size: 1.0, leading: 1.25, weight: 600, tracking: "-0.015em", wrap: "balance" },
    "body-sm":  { font: "sans", size: 0.875, leading: 1.45, weight: 400 },
    "body-xs":  { font: "sans", size: 0.75, leading: 1.4, weight: 400 },
    "mono-sm":  { font: "mono", size: 0.8125, leading: 1.4, weight: 400, numeric: "tabular-nums" },
    label:      { font: "sans", size: 0.875, leading: 1.2, weight: 500, trim: true },
    caption:    { font: "sans", size: 0.75, leading: 1.4, weight: 400 },
    eyebrow:    { font: "mono", size: 0.75, leading: 1.2, weight: 500, tracking: "0.08em", transform: "uppercase", trim: true },
  },

  /* Surface Scopes (Shared Overrides + Exclusive Roles + Optional Path Guards) */
  scopes: {
    app: {
      paths: ["src/app/(app)/**", "src/components/app/**"],
      exclusiveRoles: {
        kpi: { font: "sans", size: 1.75, leading: 1.05, weight: 600, tracking: "-0.03em", numeric: "tabular-nums", trim: true },
      },
    },
    landing: {
      paths: ["src/app/(marketing)/**", "src/components/landing/**"],
      tags: {
        h1: { font: "display", size: { min: 2.25, max: 3.5, unit: "svi" }, leading: 1.04, weight: 400, tracking: "-0.02em", wrap: "balance", trim: true },
        p:  { font: "sans", size: 1.0625, leading: 1.65, weight: 400, wrap: "pretty" },
      },
      exclusiveRoles: {
        heroDisplay: { font: "display", size: { min: 2.75, max: 4.5, unit: "svi" }, leading: 1.0, weight: 400, tracking: "-0.03em", wrap: "balance", trim: true },
      },
    },
  },
} satisfies TypeConfig;
```

### 5.2 Reference Core Compiled CSS (`src/styles/type/type.generated.css` — Default Safe `scopeMode: "selectors"`)

CSS

# 

```
/* ============================================================================
 * UI TYPOGRAPHY CONTRACT MANIFEST (Type Engine v1.9 — Do Not Edit)
 * Layers:    @layer type.base, type.role, type.safety (Pure W3C CSS — zero host coupling)
 * Preset:    neo-grotesk (emit: selectors | prose quarantine: .typeset)
 * Fonts:     sans (Inter Variable), display (Instrument Serif), mono (hostVar)
 * UI Tags:   h1-h6, p, small, code, input/select/textarea (prose handled by .typeset)
 * Shared Roles: title-sm, body-sm, body-xs, mono-sm, label, caption, eyebrow
 * Scope "app" ONLY:     kpi
 * Scope "landing" ONLY: heroDisplay
 * Scopes:    data-type-scope="app | landing"
 * Controls:  data-type-container | data-type-ugc | data-type-ignore | data-type-resume | data-type-truncate
 * Rules:     Use semantic UI tags (<h1>-<h6>, <p>, <small>, <code>) or data-type-role.
 *            Wrap Markdown/long-form prose in .typeset (never style prose with UI roles).
 *            NEVER write raw font-size/line-height/letter-spacing or Tailwind text-xs..9xl,
 *            leading-*, tracking-* classes. Color/align text-* (text-muted-foreground,
 *            text-center, truncate, line-clamp-*) are allowed. Never cross scope roles.
 * ============================================================================ */

@layer type.base, type.role, type.safety;

/* 1. Self-Hosted Webfonts & Single-Baseline SFNT Calibrated Fallbacks */
@font-face {
  font-family: "Inter Variable";
  src: url("/fonts/inter-var.woff2") format("woff2");
  font-weight: 100 900;
  font-style: normal;
  font-display: swap;
}

@font-face {
  font-family: "Inter Variable Fallback";
  src: local("Arial");
  size-adjust: 107.01%;
  ascent-override: 90.49%;
  descent-override: 22.56%;
  line-gap-override: 0%;
}

@font-face {
  font-family: "Instrument Serif";
  src: url("/fonts/instrument-serif.woff2") format("woff2");
  font-weight: 400;
  font-style: normal;
  font-display: swap;
}

@font-face {
  font-family: "Instrument Serif Fallback";
  src: local("Times New Roman");
  size-adjust: 88.42%;
  ascent-override: 104.20%;
  descent-override: 26.80%;
  line-gap-override: 0%;
}

/* 2. Shared Font Plumbing, UI Tag Rules & Safe Selector Prose Quarantine */
@layer type.base {
  /* Published on :root so external .typeset prose shares calibrated font stacks natively */
  :root {
    --type-font-sans: "Inter Variable", "Inter Variable Fallback", system-ui, -apple-system, sans-serif;
    --type-font-display: "Instrument Serif", "Instrument Serif Fallback", Georgia, serif;
    --type-font-mono: var(--font-geist-mono), ui-monospace, SFMono-Regular, Menlo, monospace;
    --type-leading-min: 1.5;
    --type-input-size: 0.875rem;
  }

  /* Complete Scope Variable Tables (app default vs. landing override) */
  :root,
  [data-type-scope="app"] {
    --type-h1-font: var(--type-font-sans);
    --type-h1-size: clamp(1.75rem, calc(1.5428rem + 0.884svi), 2.25rem);
    --type-h1-leading: 1.12;
    --type-h1-weight: 600;
    --type-h1-tracking: -0.025em;
    --type-p-size: 0.9375rem;
    --type-p-leading: 1.6;
  }

  [data-type-scope="landing"] {
    --type-h1-font: var(--type-font-display);
    --type-h1-size: clamp(2.25rem, calc(1.7320rem + 2.210svi), 3.5rem);
    --type-h1-leading: 1.04;
    --type-h1-weight: 400;
    --type-h1-tracking: -0.02em;
    --type-p-size: 1.0625rem;
    --type-p-leading: 1.65;
  }

  [data-type-container] {
    container-type: inline-size;
  }

  /* Quarantined UI Tags:
   * Default branch uses :where() for zero specificity and shuts off inside .typeset.
   * [data-type-resume] branch carries real (0,1,1) specificity so interactive widgets
   * embedded inside Markdown restore UI typography cleanly over earlier .typeset rules. */
  :where(h1:not(.typeset *, [data-type-ignore] *)),
  [data-type-resume] h1 {
    --_type-leading: var(--type-h1-leading);
    font-family: var(--type-h1-font);
    font-size: var(--type-h1-size);
    line-height: var(--_type-leading);
    font-weight: var(--type-h1-weight);
    letter-spacing: var(--type-h1-tracking);
    text-wrap: balance;
    text-box-trim: trim-both;
    text-box-edge: cap alphabetic;
    margin-block: 0;
  }

  :where(h3:not(.typeset *, [data-type-ignore] *)),
  [data-type-resume] h3 {
    --_type-leading: 1.25;
    font-family: var(--type-font-sans);
    font-size: 1.125rem;
    line-height: var(--_type-leading);
    font-weight: 600;
    letter-spacing: -0.015em;
    text-wrap: balance;
    margin-block: 0;
  }

  :where(p:not(.typeset *, [data-type-ignore] *)),
  [data-type-resume] p {
    --_type-leading: var(--type-p-leading);
    font-family: var(--type-font-sans);
    font-size: var(--type-p-size);
    line-height: var(--_type-leading);
    font-weight: 400;
    text-wrap: pretty;
    margin-block: 0;
  }

  :where(code:not(.typeset *, [data-type-ignore] *)),
  [data-type-resume] code {
    --_type-leading: 1.5;
    font-family: var(--type-font-mono);
    font-size: 0.875rem;
    line-height: var(--_type-leading);
    font-weight: 400;
  }

  :where(input, select, textarea):not(.typeset *, [data-type-ignore] *),
  [data-type-resume] :is(input, select, textarea) {
    --_type-leading: 1.4;
    font-family: var(--type-font-sans);
    font-size: var(--type-input-size);
    line-height: var(--_type-leading);
  }
  /* ...remaining Tier 1 UI tags (h2, h4, h5, h6, small) emit identically; ul/ol/li/pre/blockquote untouched */
}

/* 3. 16-Property Atomic Semantic Roles & Generalized N-Scope Isolation */
@layer type.role {
  /* Standardized 7-Role Compact App Micro-Scale */
  [data-type-role="body-sm"] {
    --_type-leading: 1.45;
    font-family: var(--type-font-sans);
    font-size: 0.875rem;
    font-weight: 400;
    font-style: normal;
    font-stretch: normal;
    font-optical-sizing: auto;
    font-variant-numeric: normal;
    font-feature-settings: normal;
    line-height: var(--_type-leading);
    letter-spacing: normal;
    text-transform: none;
    text-decoration: none;
    text-wrap: wrap;
    text-box-trim: none;
    text-box-edge: auto;
    margin-block: 0;
  }

  [data-type-role="eyebrow"] {
    --_type-leading: 1.2;
    font-family: var(--type-font-mono);
    font-size: 0.75rem;
    font-weight: 500;
    font-style: normal;
    font-stretch: normal;
    font-optical-sizing: auto;
    font-variant-numeric: normal;
    font-feature-settings: normal;
    line-height: var(--_type-leading);
    letter-spacing: 0.08em;
    text-transform: uppercase;
    text-decoration: none;
    text-wrap: nowrap;
    text-box-trim: trim-both;
    text-box-edge: cap alphabetic;
    margin-block: 0;
  }
  /* ...remaining shared micro-scale roles (title-sm, body-xs, mono-sm, label, caption) emit identically */

  /* Base Scope ("app") Exclusive Role ("kpi") — Generalized N-Scope Isolation
   * Specificity ladder: Enable (0,1,0) < Neutralize in any foreign scope (0,3,0) < Re-enable in nested app (0,4,0) */
  [data-type-role="kpi"],
  [data-type-scope]:not([data-type-scope="app"]) [data-type-scope="app"] [data-type-role="kpi"],
  [data-type-scope]:not([data-type-scope="app"]) [data-type-scope="app"][data-type-role="kpi"] {
    --_type-leading: 1.05;
    font-family: var(--type-font-sans);
    font-size: 1.75rem;
    font-weight: 600;
    font-style: normal;
    font-stretch: normal;
    font-optical-sizing: auto;
    font-variant-numeric: tabular-nums;
    font-feature-settings: normal;
    line-height: var(--_type-leading);
    letter-spacing: -0.03em;
    text-transform: none;
    text-decoration: none;
    text-wrap: nowrap;
    text-box-trim: trim-both;
    text-box-edge: cap alphabetic;
    margin-block: 0;
  }

  [data-type-scope]:not([data-type-scope="app"]) [data-type-role="kpi"],
  [data-type-scope]:not([data-type-scope="app"])[data-type-role="kpi"] {
    --_type-leading: revert-layer;
    font-family: revert-layer;
    font-size: revert-layer;
    font-weight: revert-layer;
    font-style: revert-layer;
    font-stretch: revert-layer;
    font-optical-sizing: revert-layer;
    font-variant-numeric: revert-layer;
    font-feature-settings: revert-layer;
    line-height: revert-layer;
    letter-spacing: revert-layer;
    text-transform: revert-layer;
    text-decoration: revert-layer;
    text-wrap: revert-layer;
    text-box-trim: revert-layer;
    text-box-edge: revert-layer;
    margin-block: revert-layer;
  }

  /* Secondary Scope ("landing") Exclusive Role ("heroDisplay") — Generalized N-Scope Isolation
   * Specificity ladder: Enable inside landing (0,2,0) < Neutralize in any nested foreign scope (0,4,0) */
  [data-type-scope="landing"] [data-type-role="heroDisplay"],
  [data-type-scope="landing"][data-type-role="heroDisplay"] {
    --_type-leading: 1.0;
    font-family: var(--type-font-display);
    font-size: clamp(2.75rem, calc(2.0249rem + 3.094svi), 4.5rem);
    font-weight: 400;
    font-style: normal;
    font-stretch: normal;
    font-optical-sizing: auto;
    font-variant-numeric: normal;
    font-feature-settings: normal;
    line-height: var(--_type-leading);
    letter-spacing: -0.03em;
    text-transform: none;
    text-decoration: none;
    text-wrap: balance;
    text-box-trim: trim-both;
    text-box-edge: cap alphabetic;
    margin-block: 0;
  }

  [data-type-scope="landing"] [data-type-scope]:not([data-type-scope="landing"]) [data-type-role="heroDisplay"],
  [data-type-scope="landing"] [data-type-scope]:not([data-type-scope="landing"])[data-type-role="heroDisplay"] {
    --_type-leading: revert-layer;
    font-family: revert-layer;
    font-size: revert-layer;
    font-weight: revert-layer;
    font-style: revert-layer;
    font-stretch: revert-layer;
    font-optical-sizing: revert-layer;
    font-variant-numeric: revert-layer;
    font-feature-settings: revert-layer;
    line-height: revert-layer;
    letter-spacing: revert-layer;
    text-transform: revert-layer;
    text-decoration: revert-layer;
    text-wrap: revert-layer;
    text-box-trim: revert-layer;
    text-box-edge: revert-layer;
    margin-block: revert-layer;
  }
}

/* 4. Quarantined Mobile, Language-Aware Script, UGC & Truncation Safety Layer */
@layer type.safety {
  /* Prevent iOS Safari involuntary focus auto-zoom on compact UI inputs */
  @media (pointer: coarse) {
    :where(input, select, textarea):not(.typeset *, [data-type-ignore] *),
    [data-type-resume] :is(input, select, textarea) {
      font-size: max(1rem, var(--type-input-size, 1rem));
    }
  }

  /* Disable optical cap-height trim on non-Latin scripts (native :lang inheritance respects inner lang="en"),
   * untrusted UGC subtrees, and single-line or multi-line clamped text */
  :where(:lang(ar, fa, he, hi, bn, ta, te, kn, ml, th, ja, zh, ko)),
  [data-type-ugc],
  [data-type-ugc] *,
  :where(.truncate, [class*="line-clamp-"], [data-type-truncate]) {
    text-box-trim: none;
    text-box-edge: auto;
  }

  /* Quarantined unitless leading floor applied STRICTLY to UI text tags & roles —
   * never '*', and never crushes dedicated .typeset Markdown prose leading */
  :where(h1, h2, h3, h4, h5, h6, p, small, code):not(.typeset *, [data-type-ignore] *):lang(ar, fa, he, hi, bn, ta, te, kn, ml, th, ja, zh, ko),
  [data-type-resume] :is(h1, h2, h3, h4, h5, h6, p, small, code):lang(ar, fa, he, hi, bn, ta, te, kn, ml, th, ja, zh, ko),
  [data-type-role]:lang(ar, fa, he, hi, bn, ta, te, kn, ml, th, ja, zh, ko),
  [data-type-ugc] :is(h1, h2, h3, h4, h5, h6, p, small, code, [data-type-role]):not(.typeset *, [data-type-ignore] *),
  :is(h1, h2, h3, h4, h5, h6, p, small, code, [data-type-role])[data-type-ugc] {
    line-height: max(var(--_type-leading, 1.5), var(--type-leading-min));
  }

  /* Neutralize uppercase transforms on caseless UI text (respects inner lang="en" via native :lang()) */
  :where(h1, h2, h3, h4, h5, h6, p, small, code):not(.typeset *, [data-type-ignore] *):lang(ar, fa, he, hi, bn, ta, te, kn, ml, th, ja, zh, ko),
  [data-type-resume] :is(h1, h2, h3, h4, h5, h6, p, small, code):lang(ar, fa, he, hi, bn, ta, te, kn, ml, th, ja, zh, ko),
  [data-type-role]:lang(ar, fa, he, hi, bn, ta, te, kn, ml, th, ja, zh, ko) {
    text-transform: none;
  }

  [data-type-ugc] {
    overflow-wrap: anywhere;
  }
}
```

### 5.3 Opt-In Modern `@scope` Emission (`scopeMode: "scope"`)

For greenfield applications targeting modern Baseline 2026+ browsers only, setting `scopeMode: "scope"` replaces the tag quarantine selectors in `@layer type.base` and `@layer type.safety`, as well as sibling neutralization rules in `@layer type.role`, with native CSS donut `@scope` boundaries—supporting arbitrary N-level alternating prose/app and scope nesting:

CSS

# 

```
/* Resumable Prose Quarantine Donut (applies cleanly to both @layer type.base and @layer type.safety) */
@scope (:root, [data-type-resume]) to (.typeset, [data-type-ignore]) {
  h1 { /* ... */ }
  h3 { /* ... */ }
  p  { /* ... */ }
  code { /* ... */ }
  input, select, textarea { /* ... */ }
}

/* Native Scope Boundary for Exclusive Roles */
@scope (:root:not([data-type-scope]), [data-type-scope="app"]) to ([data-type-scope]:not([data-type-scope="app"])) {
  [data-type-role="kpi"] { /* 16-property atomic reset */ }
}

@scope ([data-type-scope="landing"]) to ([data-type-scope]:not([data-type-scope="landing"])) {
  [data-type-role="heroDisplay"] { /* 16-property atomic reset */ }
}
```

### 5.4 Machine-Readable Checker Sidecar (`src/styles/type/type.contract.json`)

Emitted alongside `type.generated.css` so the identical universal `scripts/check-design-contract.mjs` reads exact scope paths, exclusive roles, and adapter rules via `JSON.parse()` in under 2ms with zero TypeScript parsing:

JSON

# 

```
{
  "contractVersion": 1,
  "socket": "type",
  "specVersion": "1.9",
  "quarantine": [".typeset"],
  "tailwindV4Enabled": true,
  "sharedRoles": ["title-sm", "body-sm", "body-xs", "mono-sm", "label", "caption", "eyebrow"],
  "scopes": {
    "app": {
      "paths": ["src/app/(app)/**", "src/components/app/**"],
      "exclusiveRoles": ["kpi"]
    },
    "landing": {
      "paths": ["src/app/(marketing)/**", "src/components/landing/**"],
      "exclusiveRoles": ["heroDisplay"]
    }
  },
  "ignorePaths": [
    "**/emails/**",
    "**/opengraph-image.*",
    "**/*.test.*",
    "design-system/**",
    "styles/type/type.generated.*",
    "src/styles/type/type.generated.*",
    "styles/typeset.css",
    "src/styles/typeset.css"
  ]
}
```

### 5.5 Preload Manifest, Optional Tailwind v4 Adapter & Markdown Prose Integration

#### `src/styles/type/type.preload.json`

JSON

# 

```
[
  {
    "href": "/fonts/inter-var.woff2",
    "as": "font",
    "type": "font/woff2",
    "crossorigin": "anonymous"
  }
]
```

#### `src/styles/type/type.tailwind.css` *(Emitted Only When `adapters.tailwindV4: true`)*

CSS

# 

```
/* Optional Tailwind v4 Adapter — Type Engine v1.9 */
@theme inline {
  --font-sans: var(--type-font-sans);
  --font-display: var(--type-font-display);
  --font-mono: var(--type-font-mono);
}
```

#### Clean Host Wiring (`src/styles/globals.css`)

Notice how the dedicated Markdown prose stylesheet (`./typeset.css`) sits inside `@layer type.base` imported *before* `type.generated.css`, sharing `--type-font-*` and semantic color tokens while allowing `[data-type-resume]` widgets to restore UI typography seamlessly:

CSS

# 

```
@layer theme, base, surface, color.base, type.base, type.role, motion.base, components, color.safety, type.safety, motion.safety, utilities;
@import "tailwindcss";
@import "./surface.css";
@import "./typeset.css" layer(type.base);
@import "./type/type.generated.css";
@import "./type/type.tailwind.css";
```

## 6. Deterministic AI Governance (Three-Ring Anti-Drift Loop)

### 6.1 Ring 1 — Zero-Duplication Skill Rule (`~/.agents/skills/typography/SKILL.md`)

Markdown

# 

```
---
name: typography
description: Always activate when authoring UI headings, body copy, labels, font scales, or embedding Markdown prose.
---

Before adding or editing any typography styling:
1. Read lines 1-20 (the UI Typography Contract Manifest) of `styles/type/type.generated.css` (or `src/styles/type/type.generated.css`).
2. Semantic UI HTML first: use bare `<h1>`–`<h6>`, `<p>`, `<small>`, and `<code>` without size, leading, or tracking utilities.
3. For compact UI chrome or when visual hierarchy differs from HTML outline (e.g., an `<h2>` styled as an eyebrow), apply a registered `data-type-role` from the Manifest (`title-sm`, `body-sm`, `body-xs`, `mono-sm`, `label`, `caption`, `eyebrow`).
4. Keep Markdown prose strictly separate: wrap long-form articles, docs, and MDX output in `.typeset` (handled by the dedicated prose stylesheet; never annotate Markdown prose with UI `data-type-role` attributes). When slotting an interactive UI component inside `.typeset`, wrap that component in `data-type-resume`.
5. Never write raw `font-size`, `line-height`, `letter-spacing`, or Tailwind sizing classes (`text-xs`..`text-9xl`, `text-[...]`, `leading-*`, `tracking-*`). Color, alignment, wrapping, and truncation utilities (`text-muted-foreground`, `text-center`, `text-balance`, `truncate`, `line-clamp-*`) are permitted.
6. Wrap untrusted user-generated text in `data-type-ugc`, and never use `Scope "landing" ONLY` roles (`heroDisplay`) inside App UI or `Scope "app" ONLY` roles (`kpi`) inside Marketing pages.
7. After editing UI files, run `npm run verify:design:fast` and fix every reported violation before finishing.
```

### 6.2 Ring 2 — Deferred `.d.ts` Augmentation (Dropped for v1)

**v1 drops generated `.d.ts` augmentation** (`type.generated.d.ts` is not emitted as a v1 artifact). TypeScript safety in v1 comes from strict config types in `packages/core` and `motion.generated.ts`, with `.d.ts` attribute augmentation deferred post-v1 if needed; Ring 1 Skills (`~/.agents/skills/typography/SKILL.md`) and Ring 3 (`~/scripts/check-design-contract.mjs`) remain active.

### 6.3 Ring 3 — Sub-Second Mechanical Enforcement (`~/scripts/check-design-contract.mjs`)

Executes inside the **single identical universal zero-dependency tokenizer script** (`~/scripts/check-design-contract.mjs`) shared across all installed `/ds/*` registry items (`https://r.satisium.com/ds/{guard,system,color,type,motion,surface,preset-neutral,preset-editorial}.json`):

- **Dynamic Activation & Contract Version Guard:** Discovers `type.contract.json` automatically in both `styles/type/` and `src/styles/type/` and parses it via `JSON.parse()` (`<2ms`), requiring `"contractVersion": 1` (exiting `2` with `npx shadcn@latest add @satisium/guard` if an older checker encounters a higher `contractVersion`). When installed standalone on an existing `shadcn` repo via `https://r.satisium.com/ds/guard.json` (`@satisium/guard`, no `type.contract.json`), it activates lightweight anti-drift checks (banning arbitrary `text-[...]` / `leading-[...]` / `tracking-[...]` brackets without forcing migration off standard `shadcn` markup).
- **Two Execution Speeds:**
    - `npm run verify:design:fast` — Runs `node scripts/check-design-contract.mjs` in **less than 300ms** (ideal for automated post-edit AI harness hooks such as `.claude/settings.json`).
    - `npm run verify:design` — Runs `tsc --noEmit && node scripts/check-design-contract.mjs` for CI and pre-commit verification.
- **Brownfield & Prototyping Flags:** `-changed` / `-staged` (git-diff ratchet) and `-warn` (non-blocking prototyping).
- **UI Typography Contract Rules Enforced:**
    - **Core Rules (Always Active):** Bans raw `font-size`, `line-height`, `letter-spacing`, and `font-family` declarations and inline React/Vue `style={{ fontSize, lineHeight, letterSpacing }}` outside config/generated/prose/ignored paths; verifies host `@layer` ordering (`type.role` above `type.base`, `type.safety` above `components`).
    - **Opt-In Tailwind Rules (`tailwindV4Enabled: true`):** Bans `text-xs` through `text-9xl`, arbitrary size brackets (`text-[...]`), `leading-*`, `tracking-*`, and direct `font-sans` / `font-serif` / `font-mono` overrides on UI elements. Explicitly permits semantic color, alignment, wrapping, and truncation utilities (`text-foreground`, `text-muted-foreground`, `text-center`, `text-balance`, `truncate`, `line-clamp-*`).
    - **Cross-Scope `paths` Guard:** Reads `scopes.<name>.paths` and `exclusiveRoles` from `type.contract.json` and fails immediately with a **Cross-Scope Role Violation** if an exclusive role (e.g., `data-type-role="heroDisplay"`) appears inside a foreign scope path (`src/components/app/**`).
- **Auditable Escape Hatch:**TypeScript
    
    # 
    
    ```
    // type-engine-ignore: oversized decorative watermark numeral behind empty state
    <span className="text-[120px] leading-none opacity-5">404</span>
    ```
    

## 7. Locked v1.9 Production Invariants

| **Dimension** | **v1.9 Production Guarantee** |
| --- | --- |
| **Unbranded Purity & Dual Delivery** | Universal public standard; 100% unbranded consumer files and zero runtime npm dependencies. Supports both **Static-Only Consumer Mode** (compiled files from `https://r.satisium.com/ds/{name}.json` with Split-Target `styles/*`, `~/scripts/*`, `~/.agents/skills/*`, zero `~/src/`, zero `~/AGENTS.md`) and **Local Authoring Mode** (`npx satisium build` via pure-JS `jiti`). `type.generated.css` is 100% pure W3C CSS (`@layer type.base, type.role, type.safety;`). |
| **Host Loader / Pure Compiler Split** | Host Loader resolves `preset` + `extends` chains (pure-JS `jiti` via `npx satisium build` or Studio fetch), reads `.woff2` buffers, and injects `decompressWoff2` (Node `zlib` or browser WASM); `compileType(resolvedChain, fontBuffers, decompressWoff2)` is 100% synchronous, zero-`fs`, and browser-isomorphic. |
| **Strict UI vs. Markdown Prose Separation** | UI Tier 1 floor covers strictly UI-native tags (`h1`–`h6`, `p`, `small`, `code`, form controls) with zero margins and optical trim; long-form editorial prose (`ul`, `ol`, `li`, `pre`, `blockquote`, tables, vertical rhythm) lives in its own dedicated stylesheet (`.typeset`), sharing calibrated `--type-font-*` stacks and semantic color variables natively. |
| **Unlimited Fonts & Single-Baseline CLS Calibration** | Supports self-hosted `.woff2` SFNT binary calibration against a single exact generic baseline (`Arial` / `Times New Roman` / `Courier New`, emitting one accurate fallback `@font-face` per face + `type.preload.json`), zero-duplicate framework `hostVar` bridges (`next/font/google`), and plain HTML external Google Fonts stacks. |
| **Tag-First + Compact App Micro-Scale** | Semantic UI HTML tags style automatically alongside the standardized 7-role Compact App Micro-Scale (`title-sm`, `body-sm`, `body-xs`, `mono-sm`, `label`, `caption`, `eyebrow`) and 16-property atomic role resets preventing tag bleed. |
| **Zoom-Safe Fluidity & Optical Trim** | Exact `svi` (and opt-in `cqi`) linear clamps with mandatory `rem` intercept and WCAG 1.4.4 compile-time ratio checks; progressive `text-box-trim` cap-height centering guarded automatically against `.truncate`, `[class*="line-clamp-"]`, and `[data-type-truncate]` descender clipping. |
| **Safe Quarantine Default & N-Scope Isolation** | Defaults to universally compatible `scopeMode: "selectors"` with `.typeset` / `[data-type-ignore]` quarantine across both `type.base` and `type.safety`, real `(0,1,1)` `[data-type-resume]` widget restoration, and generalized N-scope 16-property `revert-layer` exclusive-role isolation; opt-in `scopeMode: "scope"` available for modern-only targets. |
| **Quarantined Unitless Script & Mobile Safety** | `@layer type.safety` enforces coarse-pointer `max(1rem, ...)` iOS zoom safety, native `:lang(...)` optical-trim removal and caseless-script protection (respecting inner `lang="en"`), and unitless `max(var(--_type-leading, 1.5), var(--type-leading-min))` applied strictly to quarantined UI text tags and roles—never `*` and never crushing `.typeset` Markdown prose leading. |
| **Sidecar-Backed `<300ms` Governance** | At-most-20-line Manifest Header + thin `SKILL.md` + strict config types in `packages/core` (v1 drops `*.generated.d.ts`) + `type.contract.json` (`contractVersion: 1`, `specVersion: "1.9"`) + identical universal `~/scripts/check-design-contract.mjs` (`verify:design:fast` in `<300ms`, dual-path discovery, standalone `/ds/guard.json` support, `--changed`/`--warn`, cross-scope `paths` enforcement, auditable escape hatch). |

