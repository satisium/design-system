
**Document Type:** Production System Architecture, Compiler & Preset Conformance Specification

**Version:** 1.6 (Final Locked Production Specification — Generalized `1..N` Runtime Modes + Native `next-themes` Interop + Pluggable `standard` & `adapter` Architecture + Host Loader / Pure Compiler Split + Per-Cell Deterministic High-Contrast Safety + `color.contract.json` Sidecar + 100% Unbranded Consumer Contract)

**Target Audience:** Design Engineers, Frontend Architects, Design Systems Leads, Platform Engineers, AI Coding Agents

**Runtime Footprint:** 0 KB JavaScript (100% Pure W3C CSS Core Contract)

**Distribution Model:** Strict Copy-Owned, 100% Unbranded Source Files via Open Static JSON Registry (`shadcn` `registry-item.json` Schema — Zero Runtime `node_modules` Dependencies)

## 0. Project Context, Architectural Boundaries & Explicit Non-Goals

### 0.1 Core Problem Statement

Color is the most brittle surface layer in modern frontend codebases. Hand-maintained `:root` and `.dark` stylesheets rapidly degrade as products scale: raw `#hex`, `rgb()`, and `oklch()` literals leak into components, unregistered utility grays (`bg-zinc-900`, `text-slate-400`) fracture visual consistency, manual `dark:*` overrides break whenever a subtree is inverted or switched to a third theme (`sepia`, `dim`, `midnight`), native scrollbars and `<select>` menus clash with inverted dark panels, multi-surface products (`app` dashboards vs. `landing` pages) bleed accent tokens across boundaries, and high-contrast accessibility modes create silent CSS variable cycles or require `!important` hacks.

This specification extracts Application and Marketing Color into a standalone, framework-agnostic **Two-Phase Compiler Contract**:

- **Authoring Time (Unrestricted Craft):** Zero artificial limits while sculpting—arbitrary kebab-case token names, **1, 2, or N runtime themes/modes** (`light`, `dark`, `sepia`, `dim`, `midnight`, etc.), build-time OKLCH seed helpers, cycle-checked semantic aliases, unconditional manual `oklch()` overrides, pluggable ecosystem validation contracts (`standard: "shadcn" | "minimal" | "none" | CustomContract`), fractal `extends` inheritance (`Global → Group → Sub-Group → App`), and multi-surface scopes (`app` vs. `landing`).
- **Consumption Time (Sealed Determinism):** Once compiled, all perceptual color math, alias resolution, `Scope × Mode` matrices, native `color-scheme` bindings, inversion rules, per-cell static high-contrast safety literals, and checker metadata freeze into lightweight, copy-owned, unbranded files (`color.generated.css`, `color.contract.json`, and optional `color.tailwind.css`; v1 drops `*.generated.d.ts`). Developers and AI agents consume registered semantic tokens strictly—never scattering raw color literals, unregistered palettes, or manual `dark:*` overrides.

### 0.2 Universal Public Standard, Unbranded Consumer Code & Compiler Delivery

- **Universal Public Standard (Zero Brand Lock-In):** The declarative schema, browser-isomorphic pure-TS compiler (`compileColor`), compiled W3C CSS contract, and zero-drift governance loop are a universal public standard for any developer or organization on any web stack. Every file installed into a consumer repository is **100% unbranded** (`design-system/color.config.ts`, `styles/color/*`, `~/scripts/check-design-contract.mjs`, `~/.agents/skills/color/SKILL.md`). Third-party branding appears only as the optional external registry/CLI origin (`https://r.satisium.com/ds/*` / `npx satisium`)—never inside the consumer's source tree or `package.json` (and the registry never ships `~/AGENTS.md`).
- **Pure Web Platform CSS Core (Zero Host-Framework Coupling):** Core `color.generated.css` emits strictly W3C standard CSS (`@layer color.base, color.safety;`, static `oklch(...)` custom properties, `color-scheme`, mode/scope/inversion selectors, and pre-resolved high-contrast safety). It contains zero Tailwind directives (`@theme inline`) and zero host-framework layer names—running natively in plain HTML, CSS Modules, Astro, Svelte, Vue, React, and Web Components. Framework mappings emit strictly into opt-in adapters such as `color.tailwind.css`.
- **Two Zero-Runtime-Dependency Consumption Modes:**
    1. **Static-Only / Registry Consumer Mode:** Installs strictly compiled outputs (`color.generated.css`, `color.contract.json`, opt-in `color.tailwind.css`, `SKILL.md`, and universal `~/scripts/check-design-contract.mjs`). Zero local compiler, zero config file, zero npm dependencies. Users customize visually in browser Studios and hot-swap via static `/ds/*.json` registry snapshots (`https://r.satisium.com/ds/{name}.json`).
    2. **Local Authoring Mode:** Adds `design-system/color.config.ts` (typed optionally via `@satisium/design-core` in `devDependencies` or plain `satisfies` / JSDoc), compiled locally via one-shot `npx satisium build` / `dev` (invoking `packages/cli` + `packages/core` Host Loader via pure-JS `jiti`). In both workflows, production `dependencies` carry **zero** design-system runtime packages.
- **Visual Authoring Studios Are Optional Helper UIs:** Browser-based color studios import the exact same pure-TypeScript `compileColor()` package client-side (never maintaining a diverging copy) to sculpt OKLCH ramps, audit WCAG/APCA contrast and Display P3 gamuts, preview nested `Scope × Mode × Invert` trees, and export universal copy-owned files or static registry snapshots.

### 0.3 Authoring-Time Presets vs. Runtime Modes vs. Runtime Scopes

Color v1.6 cleanly separates three orthogonal axes of variation:

- **Color Presets (Authoring-Time Identity):** A pure declarative base pack (`color.preset.json` / `https://r.satisium.com/ds/preset-{name}.json`) defining default modes, semantic tokens, and scopes at compile time. Swapping a preset replaces `color.generated.css`, `color.contract.json`, and optional `color.tailwind.css` with zero edits to component JSX.
- **Runtime Modes (`modes` — `1..N` Themes):** User- or OS-switchable themes active at runtime—whether **1 mode** (dark-only or light-only with zero unused CSS), **2 modes** (`light` + `dark`), or **3+ modes** (`light`, `sepia`, `dim`, `dark`, `midnight`, etc.)—switched seamlessly via `next-themes` (`attribute="class"` or `attribute="data-theme"`), OS media queries, or subtree attributes (`data-color-mode="..."`, `data-color-mode="invert"`).
- **Runtime Scopes (`data-color-scope`):** Distinct product surfaces inside one codebase—such as calm, utilitarian `app` dashboards alongside bold, expressive `landing` pages—capable of nesting cleanly inside one another across **every** active runtime mode with zero token bleed.

### 0.4 Explicit Non-Goals

- Baking host-framework directives (`@theme inline`) or host layer names (`theme`, `components`, `utilities`) into core `color.generated.css`.
- Computing runtime semantic tokens via dynamic CSS `color-mix()` or relative color `oklch(from ...)` expressions (all color derivation executes deterministically at compile time).
- Shipping runtime JavaScript theme-injection engines or React context providers (standard class/attribute toggles such as `next-themes` or native CSS media queries switch compiled CSS directly).
- Generating typography, motion, or layout utilities inside the color socket.
- Silently mutating author-specified `oklch()` literals during compilation (diagnostics warn; the designer retains final authority).

## 1. Failure Modes Resolved by v1.6

1. **Hardcoded Binary Light/Dark Lock-In:** Replaces binary `{ light, dark }` assumptions with a generalized `modes` registry supporting **1 mode** (zero dead CSS), **2 modes** (standard light/dark), or **N runtime themes** (`light`, `sepia`, `dim`, `dark`, `midnight`, etc.) with `next-themes` (`class` or `data-theme`) drop-in compatibility.
2. **Cross-Group Mode Explosion & Repetitive Config Authoring:** Resolves the full `Scope × Mode` matrix automatically through the 4-pass merge and optional `extendsMode` inheritance (`sepia` inherits unchanged tokens from `light`; `dim` inherits from `dark`), so adding a 3rd or 4th runtime theme never breaks scoped surfaces (`app` vs. `landing`) or forces redundant token duplication.
3. **Ecosystem Lock-In vs. Preset Portability (`standard` & `adapter` Separation):** Decouples the compiler core from any single UI library by separating **validation contracts (`standard`)** from **output emitters (`adapters`)**—shipping `"shadcn"` + `tailwindV4` as the default starter while supporting `"minimal"`, `"none"`, custom organization contracts, and future ecosystem adapters (W3C DTCG JSON, Material 3, Radix, Mantine, native mobile) with zero core rewrites.
4. **Catastrophic `@scope` Breakage on Older Browsers (Safe Universal Default):** CSS `@scope` fails non-gracefully—unsupported browsers (Safari 17.3 and earlier, older corporate WebViews, headless PDF renderers) drop entire `@scope` blocks and render unstyled surfaces. v1.6 defaults to universally compatible standard selectors (`scopeMode: "selectors"`), keeping native donut `@scope` as an explicit opt-in (`scopeMode: "scope"`) for modern-only targets requiring arbitrary N-level alternating nesting.
5. **Mismatched Native Browser Controls (`color-scheme` Parity):** Every single resolved `(Scope, Mode)` and inversion block emits explicit `color-scheme: light;` or `color-scheme: dark;` derived from each mode's `scheme` property—so scrollbars, date pickers, native `<select>` menus, and `light-dark()` elevation shadows in `surface.css` match every theme and inverted card automatically.
6. **Broken Forced-Mode Parents, Scoped Inversions & Local Double-Inversions:** Emits a verified specificity ladder where:
    - Forced-mode parent → scoped child (`[data-color-mode="dark"] [data-color-scope="landing"]`) preserves parent polarity.
    - Scoped parent → inverted child (`[data-color-scope="landing"] [data-color-mode="invert"]:not([data-color-scope])`) preserves `landing` scope tokens and exclusive tokens (`-hero-glow`).
    - Local double-inversion (`<html> (light) → <section data-color-mode="dark"> → <div data-color-mode="invert">`) resolves cleanly back to `light` via zero-specificity `:where(:root:not(...))` default-root guards.
    - Re-scoped children (`<div data-color-scope="app" data-color-mode="invert">`) are protected via `:not([data-color-scope])`.
7. **Stale Exclusive Token Bleed Across Nested Scopes:** Enforces **Complete Scope Emission** (100% of surviving varying shared tokens emitted per `(Scope, Mode)` block) plus explicit sibling `initial` resets (`-hero-glow: initial` in `app`; `-rail-bg: initial` in `landing`) so nested previews never inherit foreign exclusive tokens.
8. **Cyclic Variable Bugs & Hue Clashes Under High Contrast (`@layer color.safety`):** Computes per-`(Scope, Mode)` high-contrast overrides deterministically from post-merge, post-alias resolved `oklch(...)` values—preserving each mode's hue while guaranteeing AAA ink (`>= 7:1`) and UI border (`>= 3:1`) contrast as **static `oklch(...)` literals** (zero `var(--*)` chains, zero `!important`), deduplicated across identical cells.
9. **Broken Translucent Scrims Under Tailwind Palette Lockdown:** When `adapters.tailwindV4.lockPalette: true` strips Tailwind's built-in color palettes (`-color-*: initial;`), `color.tailwind.css` preserves `-color-transparent` and `-color-current`—and preserves `-color-black` / `-color-white` when `allowBlackWhiteScrims: true` so translucent modal scrims (`bg-black/50`) work natively while the contract checker blocks bare opaque `bg-white` / `text-black`. Repositories enforcing strict semantic scrims via the `scrim` pack set `allowBlackWhiteScrims: false` to lock out black/white completely.
10. **Checker Config Parsing Fragility & Browser Purity Violations:** Splits Host Config Loading (`fs` / `fetch` / TS stripping) from pure synchronous `compileColor(resolvedChain)`, and emits a tiny `color.contract.json` sidecar so the zero-dependency `scripts/check-design-contract.mjs` reads scope paths, exclusive tokens, and scrim policy via `JSON.parse()` in under 2ms with zero TS parsing.

## 2. Two-Phase Compiler Pipeline, Host/Core Split & Merge Precedence

To preserve **100% browser isomorphism** (zero Node `fs` or network calls inside the compiler core) while supporting fractal `extends` chains and named presets, the pipeline is formally split into two stages:

### Stage A — Host Loader (`npx satisium build` / `packages/cli` + `packages/core` Host Loader / Browser Studio)

1. **Node Local Builds:** Executes `design-system/color.config.ts` using bundled pure-JS **`jiti`** invoked by `npx satisium build` (`packages/cli` + `packages/core` Host Loader)—working identically across Node `22+`, CommonJS and ESM repositories, and extensionless relative imports with zero consumer `tsx` or `ts-node` dependencies.
2. **Chain Resolution:** Resolves any named `preset` (from built-in presets or fetched `color.preset.json`) and walks local/relative `extends` file paths (`Global → Group → Sub-Group → Local`) into an ordered array of plain JavaScript objects:TypeScript
    
    # 
    
    ```
    type ResolvedColorChain = readonly [
      preset?: PartialColorConfig,
      ...ancestors: PartialColorConfig[],
      local: ColorConfig,
    ];
    ```
    
3. **Browser Studios:** Construct the exact same `ResolvedColorChain` plain object array in memory from fetched preset JSON + live user edits—never touching a filesystem.

### Stage B — Pure Stateless Compiler (`compileColor(resolvedChain, options?)`)

Accepts strictly plain objects (zero `fs`, zero `fetch`, zero React, zero side effects) and executes **6 deterministic stages**:

1. **4-Pass Merge & `extendsMode` Resolution:** Merges `preset` → `extends` chain → local config → `scopes` per leaf key across the full `Scope × Mode` matrix. Resolves cycle-checked `extendsMode` inheritance so omitted per-mode keys inherit cleanly from their parent mode.
2. **Three-Gear Value & Alias Graph Resolution:** Evaluates Gear 1 OKLCH seed helpers (`deriveNeutralScale`, `deriveActionStates`), validates Gear 2 `{ alias: "..." }` chains for cycles (aborting with an exact cycle trace on any loop), applies Gear 3 manual `oklch()` overrides unconditionally, and stores both symbolic links (`var(--*)`) and concrete resolved `oklch()` leaf values per `(Scope, Mode)` cell in `ResolvedColorIR`.
3. **`standard` Contract Validation:** Looks up `config.standard` in the compiler's built-in `STANDARDS_REGISTRY` (`packages/core/src/color/standards/`: `"shadcn"`, `"minimal"`, `"none"`) or accepts an inline custom `StandardContract` object. Verifies every `requiredTokens` entry exists across every active `(Scope, Mode)` cell; extra custom and exclusive tokens always pass freely.
4. **Non-Blocking Perceptual Diagnostics:** Evaluates WCAG 2.2 contrast ratios, APCA ($L^c$) perceptual contrast, and sRGB / Display P3 gamut bounds across every `(Scope, Mode)` contrast pair, returning structured warnings without mutating author values.
5. **Pure W3C CSS Core & Sidecar Emission:** Applies Dead-Variable Elimination on `:root`, Complete Scope Emission, explicit sibling `initial` resets, native `color-scheme` bindings, per-cell deterministic high-contrast calculation in `@layer color.safety`, Manifest header generation, and `color.contract.json` sidecar serialization (v1 drops `*.generated.d.ts` emission).
6. **Pluggable Adapter Execution:** Runs enabled `ColorAdapter` emitters (e.g., `tailwindV4` → `color.tailwind.css`, or future `dtcg` / Material 3 / native adapters) against `ResolvedColorIR` and returns an immutable Virtual File Map (`Record<FilePath, FileContent>`).

### Copy-Owned Runtime Artifacts (0 KB JS, 100% Unbranded)

- `styles/color/color.generated.css` — At-most-20-line Manifest header + pure W3C CSS (`@layer color.base, color.safety;`).
- `styles/color/color.contract.json` — Compact machine-readable sidecar (`contractVersion: 1`, `specVersion: "1.6"`, `modes`, `scopes`, `scopePaths`, `exclusiveTokens`, `allowBlackWhiteScrims`, `tailwindV4Enabled`, `ignorePaths`) consumed by `~/scripts/check-design-contract.mjs`.
- `styles/color/color.tailwind.css` — *(Opt-in adapter only)* Tailwind v4 `@theme inline` semantic token mappings and configurable palette lockdown.
- `~/.agents/skills/color/SKILL.md` — Static zero-duplication AI judgment & lookup rule.
- `~/scripts/check-design-contract.mjs` — Identical universal zero-dep tokenizer script shared across all sockets, wired into `verify:design:fast` and CI `verify:design`.

*(Note on Split-Target directory layout: Static `registry-item.json` items under `https://r.satisium.com/ds/{name}.json` omit `~/` for `styles/color/*` so `shadcn` resolves relative to the project's source root—`src/styles/color/*` when `src/` exists or `styles/color/*` on root-layout projects—never hardcoding `~/src/`. Root tooling and collision-free AI skills use explicit `~/` targets (`~/scripts/check-design-contract.mjs` and `~/.agents/skills/color/SKILL.md`), never shipping `~/AGENTS.md`. Both `npx satisium init` and `scripts/check-design-contract.mjs` auto-detect both `styles/` and `src/styles/`.)*

## 3. Technical Specification: The Six-Layer Color Contract

### 3.1 Layer 1 — Generalized `1..N` Modes Registry & `next-themes` Compatibility

Modes are declared explicitly inside `modes: Record<ModeName, ModeDefinition>`:

| **Mode Property** | **Type** | **Required** | **Purpose** |
| --- | --- | --- | --- |
| **`scheme`** | `"light" \| "dark"` | Yes | Emits native CSS `color-scheme: light \| dark;` for scrollbars, form controls, `light-dark()` elevation sync in `surface.css`, and high-contrast shift direction in `@layer color.safety`. |
| **`default`** | `boolean` | Exactly one mode | Marks the `:root` baseline mode active when no mode class/attribute or OS override matches. |
| **`extendsMode`** | `ModeName` | Optional | Compile-time inheritance from another mode (e.g., `sepia` inherits from `light`; `dim` inherits from `dark`). Cycle-checked; authors only override tokens that actually differ. |
| **`invertTo`** | `ModeName` | Optional | Deterministic target mode resolved when `[data-color-mode="invert"]` is applied inside this mode (e.g., `light → dark`, `sepia → dark`, `dim → light`). |
| **`prefersColorScheme`** | `"light" \| "dark"` | Optional | Binds this mode to `@media (prefers-color-scheme: ...)` when `modeStrategy` is `"media"` or `"auto"`. |

**Exact Cardinality Behavior:**

- **1 Mode (Single-Theme Apps):** Declaring a single mode (e.g., `modes: { dark: { scheme: "dark", default: true } }`) compiles **only** `:root` and `[data-color-scope]` blocks with `color-scheme: dark`. Zero unused mode selectors, zero `@media (prefers-color-scheme)` blocks, and zero `invert` rules are emitted, and strict mode types in `packages/core` narrow cleanly to that single mode without `"invert"`.
- **2 Modes (Standard Light + Dark):** Declaring `light` and `dark` emits the lean two-mode stylesheet compatible with `.light`, `.dark`, `[data-theme]`, `[data-color-mode]`, `invert`, and `modeStrategy: "class" | "media" | "auto"`.
- **3+ Modes (Multi-Theme Runtime Switching):** Declaring `light`, `sepia`, `dim`, `dark`, `midnight`, etc. emits root `:is(.{mode}, [data-theme="{mode}"])` selectors followed by subtree `[data-color-mode="{mode}"]` override selectors across every scope—working natively with `next-themes` (`attribute="class"` or `attribute="data-theme"` with `themes={["light", "sepia", "dim", "dark"]}`), vanilla JS toggles, or scoped subtrees (`<section data-color-mode="sepia">`) with zero runtime compiler code.

### 3.2 Layer 2 — Three Gears of Authoring Authority & Compile-Time Diagnostics

Authors move fluidly across three non-exclusive authoring gears inside `color.config.ts`:

- **Gear 1 — Build-Time OKLCH Seed Helpers:** Pure TypeScript functions (`deriveNeutralScale(seed, steps)`, `deriveActionStates(primary)`) execute at compile time to generate perceptually uniform ramps in OKLCH space. Only static `oklch(L C H)` values enter CSS.
- **Gear 2 — Cycle-Checked Semantic Aliasing:** Declaring `{ alias: "primary" }` emits `var(--primary)` in `@layer color.base` so runtime relationships stay inspectable, while compiling down to its resolved `oklch(...)` value for contrast diagnostics and `@layer color.safety`. Any circular chain (`a → b → a`) aborts compilation immediately with an exact cycle trace.
- **Gear 3 — Unconditional Manual Overrides:** Any explicit `oklch(L C H)` or `oklch(L C H / A)` string overrides helpers unconditionally. The compiler never mutates an author's hand-tuned color behind their back.
- **Non-Blocking Compile-Time Diagnostics:** Every `(Scope, Mode)` cell runs automated contrast and gamut checks:
    - **WCAG 2.2 Contrast Ratio:** Checks configured foreground/background pairs against AA (`4.5:1` body, `3.0:1` large/UI) and AAA (`7.0:1`) thresholds.
    - **APCA ($L^c$) Perceptual Contrast:** Flags dark-mode polarity mismatches that WCAG 2.2 misses (e.g., thin text on deep surfaces below $L^c\ 60$).
    - **sRGB / Display P3 Gamut Audit:** Flags out-of-sRGB chroma values with optional `gamutFallback: "srgb"` dual emission (`@supports (color: oklch(0 0 0))` / gamut-mapped sRGB fallback) when wide-gamut P3 accents are desired.

### 3.3 Layer 3 — Pluggable `standard` Contracts, `adapters` & Additive Packs

The core compiler accepts **any** valid kebab-case token names. Ecosystem compatibility is factored cleanly into two pluggable extension points inside `packages/core/src/color/`—never hardcoded into core resolution math:

**1. Validation Contracts (`standard` — built-ins live in `packages/core/src/color/standards/`):**

| **standard Option** | **Where It Lives** | **Required Token Floor & Purpose** |
| --- | --- | --- |
| **`"shadcn"`** *(Default Starter)* | Built into compiler (`standards/shadcn.ts`); referenced by string in consumer config. | Enforces core UI floor (`background`, `foreground`, `card`, `popover`, `primary`, `secondary`, `muted`, `accent`, `destructive`, `border`, `input`, `ring`, plus all `-foreground` pairs) and default contrast pairs. Guarantees zero-JSX preset swaps and smooth `shadcn`/Base UI porting. |
| **`"minimal"`** | Built into compiler (`standards/minimal.ts`). | Enforces a lean editorial/marketing floor (`background`, `foreground`, `muted`, `muted-foreground`, `accent`, `accent-foreground`, `border`). |
| **`"none"`** *(or omitted)* | Built-in bypass. | Zero required tokens—complete bespoke freedom; validates syntax, alias cycles, and user-declared contrast pairs only. |
| **Custom Contract Object** | Inline in consumer `design-system/color.config.ts` or inherited `org-color.config.ts`. | `{ name: string, requiredTokens: readonly string[], contrastPairs?: readonly [fg: string, bg: string, minWcag?: number][] }` — allows organizations or future Studio extensions (Material 3, Radix, Mantine, W3C DTCG) to validate custom vocabularies with zero compiler changes. |

**2. Output Format Adapters (`adapters` — pure functions `(ir: ResolvedColorIR, opts) => VirtualFileMap`):**

- Built-in `tailwindV4` adapter emits `color.tailwind.css`.
- Additional format adapters (W3C DTCG JSON `color.tokens.json`, Material 3 `-md-sys-color-*`, Mantine/DaisyUI bridges, SwiftUI/Jetpack Compose structs) plug into `packages/core/src/color/adapters/` reading directly from `ResolvedColorIR` with zero core changes.

**3. Opt-In Additive Packs (`packs`):**

Common extended namespaces—`status` (`success`, `warning`, `info` + `-foreground` / `-subtle`), `charts` (`chart-1`..`chart-5`), `sidebar` (`sidebar`, `sidebar-foreground`, `sidebar-border`, etc.), and `scrim` (`scrim-subtle`, `scrim-heavy`)—emit **zero bytes** unless explicitly enabled in `color.config.ts`.

### 3.4 Layer 4 — Safe Selector Default, Opt-In `@scope` & Full `Scope × Mode × Invert` Isolation

#### Safe Default (`scopeMode: "selectors"`) vs. Opt-In Resumable `@scope` (`scopeMode: "scope"`)

| **Emission Mode** | **Browser Compatibility** | **Nesting & Isolation Mechanics** | **When to Use** |
| --- | --- | --- | --- |
| **`"selectors"` (Default)** | **Universal Baseline** (Chrome 88+, Safari 14+, Firefox 78+, older WebViews, PDF renderers). `:is()`, `:where()`, and `:not()` are Baseline Widely Available. | Deterministic 5-tier specificity ladder handling all `1..N` modes, root `next-themes` switches, nested scopes (`app` ↔ `landing`), forced-mode parent → scoped child, scoped parent → forced-mode/inverted child, local double-inversions, and re-scoped children. Emits root theme selectors (`.M, [data-theme="M"]`) **before** subtree override selectors (`[data-color-mode="M"]`) so single-level subtree overrides inside a root theme win cleanly by CSS source order; arbitrary multi-level nested subtree proximity requires opting into `scopeMode: "scope"`. | **Default for all production apps, SaaS, and shareable presets.** |
| **`"scope"` (Opt-In)** | Modern Baseline 2026+ only (Chrome 118+, Safari 17.4+, Firefox 146+). Unsupported browsers ignore `@scope` blocks entirely. | Native donut `@scope` boundaries (`@scope ([data-color-mode="sepia"]) to ([data-color-mode], [data-theme])`) handle arbitrary N-level alternating mode and scope nesting with zero specificity ties. | Opt-in strictly for greenfield apps targeting modern browsers only. |

**The Five-Tier Selector Specificity Ladder (`scopeMode: "selectors"`):**

1. **Tier 1 — Base Default (`(baseScope, defaultMode)`):** `:root, [data-color-scope="app"]` `(0,1,0)`. *(If `modeStrategy` is `"media"` or `"auto"`, OS `@media (prefers-color-scheme)` blocks emit immediately after using `:where(:root:not(...))` so explicit overrides always win.)*
2. **Tier 2 — Secondary Scopes in Default Mode (`(S, defaultMode)`):** `[data-color-scope="landing"]` `(0,1,0)`.
3. **Tier 3 — Explicit Mode on Root / Base Scope (`(baseScope, M)`):** Emits root theme selectors (`:is(.M, [data-theme="M"])` and their `[data-color-scope="app"]` variants) **before** subtree override selectors (`[data-color-mode="M"]` and their `[data-color-scope="app"]` variants) at `(0,1,0)` / `(0,2,0)`, so single-level `[data-color-mode="M"]` subtree overrides inside an active root theme always win by CSS source order.
4. **Tier 4 — Explicit Mode + Secondary Scopes (`(S, M)`):** Emits all root theme + secondary scope selectors (`:is(.M, [data-theme="M"]) [data-color-scope="landing"]`, etc.) **before** all subtree override + secondary scope selectors (`[data-color-mode="M"] [data-color-scope="landing"]`, etc.) at `(0,2,0)`, ensuring `<html class="dark"><section data-color-mode="light"><div data-color-scope="landing">` resolves to `light` by source order.
5. **Tier 5 — Inversion (`[data-color-mode="invert"]`):**
    - **Tier 5a (Default-Root Invert):** `:where(:root:not(<other modes>))` base-scope `(0,1,0)` and secondary-scope `(0,2,0)`.
    - **Tier 5b (Root-Theme Invert):** Explicit root theme selectors (`:is(.M, [data-theme="M"])`) inverting into base-scope `(0,2,0)` / `(0,3,0)` and secondary-scope `(0,3,0)` (beating default-root invert for local double-inversions while preserving `landing` scope and exclusive tokens).
    - **Tier 5c (Subtree-Override Invert):** Explicit subtree override selectors (`:is([data-color-mode="M"])`) emitted **after** Tier 5b, ensuring nested inversions inside a subtree override (such as `<html class="dark"><section data-color-mode="light"><div data-color-mode="invert">`) resolve against the subtree override by CSS source order.

*(Subtree Proximity Note: Under `scopeMode: "selectors"`, single-level subtree overrides work cleanly because `[data-color-mode="M"]` follows root `.M, [data-theme="M"]` in source order. Arbitrary multi-level nested subtree proximity—such as nesting multiple alternating `[data-color-mode]` containers inside one another—requires opting into `scopeMode: "scope"`.)*

**Multi-Scope Zero-Bleed Invariants:**

1. **Dead-Variable Elimination:** Tokens identical across every `(Scope, Mode)` cell emit once on `:root`.
2. **Complete Scope Emission:** Every `(Scope, Mode)` block emits 100% of surviving varying shared tokens—never sparse diffs—so nested scopes inherit zero stale parent tokens.
3. **Explicit Sibling Resets:** Exclusive tokens (`-hero-glow` in `landing`, `-rail-bg` in `app`) emit `-<token>: initial;` inside every foreign scope block.
4. **Collision-Free Namespace:** All attributes live strictly under `data-color-scope` and `data-color-mode` (plus standard `.light`, `.dark`, `.{mode}`, and `[data-theme="{mode}"]` root interoperability).

### 3.5 Layer 5 — Per-Cell Deterministic High-Contrast & Forced-Colors Safety (`@layer color.safety`)

Lives strictly above `color.base` and `components` with zero `!important`:

- **`@media (prefers-contrast: more)` — Exact Per-Cell Deterministic Algorithm:**
    1. For every resolved `(Scope, Mode)` cell in `ResolvedColorIR`, read the concrete resolved `oklch(L C H)` values (post-4-pass merge, post-`extendsMode`, post-alias) for `background`, `muted-foreground`, `border`, and any alias targeting `border` (such as `input`).
    2. Determine shift direction from the cell's `scheme`: **darken** (`L` downward) for `scheme: "light"`, **brighten** (`L` upward) for `scheme: "dark"`.
    3. Binary-search `L` (in `[0, 1]`, precision `0.001`) preserving the token's original hue `H` (and clamping chroma `C` within sRGB gamut bounds at the new `L`) until:
        - `muted-foreground` vs. `background` achieves **WCAG 2.2 contrast `>= 7.0:1`** (AAA text legibility).
        - `border` vs. `background` achieves **WCAG 2.2 contrast `>= 3.0:1`** (WCAG 1.4.11 non-text UI contrast).
    4. Resolve any alias referencing `border` (e.g., `input`) to the exact same static `oklch(...)` literal so zero `var(--*)` chains exist inside `@layer color.safety`.
    5. **Deduplicate identical output cells with root-before-subtree ordering:** Cells producing identical boosted tuples merge selector lists cleanly within the same selector tier, emitting root theme selectors (`.<mode>, [data-theme="<mode>"]`) **before** subtree override selectors (`[data-color-mode="<mode>"]`)—and root-theme inverts before subtree-override inverts—while tinted modes (`sepia`, `dim`) or scoped backgrounds with distinct `background` lightness/hue emit their own hue-faithful static `oklch(...)` rules.
- **`@media (forced-colors: active)`:** Ensures semantic focus rings and hairline borders degrade cleanly onto system `Highlight` and `CanvasText` keywords instead of vanishing in Windows High Contrast Mode.

### 3.6 Layer 6 — Opt-In Tailwind v4 Adapter, `surface.css` Sync & Preset Conformance

- **Optional `src/styles/color/color.tailwind.css` (`adapters.tailwindV4.enabled: true`):**
    - Maps every registered semantic token and exclusive token inside `@theme inline` (`-color-background: var(--background);`, `-color-hero-glow: var(--hero-glow);`, etc.).
    - When `lockPalette: true`, emits `-color-*: initial;` at the top of `@theme inline` to strip default Tailwind gray/color palettes (`bg-zinc-900`, `text-slate-500`) while always preserving `-color-transparent: transparent;` and `-color-current: currentColor;`. When `allowBlackWhiteScrims: true` (default), it also preserves `-color-black: #000000;` and `-color-white: #ffffff;` so translucent backdrop scrims (`bg-black/50`) work natively while the contract checker blocks bare opaque `bg-white`/`text-black`. Repositories enforcing strict semantic scrims via the `scrim` pack set `allowBlackWhiteScrims: false` to omit `-color-black` and `-color-white` completely.
- **Automatic Multi-Mode Sync With `surface.css`:** Because Color v1.6 emits `color-scheme: light` or `color-scheme: dark` on every mode (`light`, `sepia`, `dim`, `dark`, `invert`), static `surface.css` v1.3 elevation shadows evaluate `light-dark(...)` dynamically against inherited `color-scheme` (with a `@supports not` fallback)—automatically giving every light-scheme mode (`light`, `sepia`) crisp drop shadows and every dark-scheme mode (`dark`, `dim`, `midnight`) deep depth plus `1px` top-edge specular rim highlights with zero manual selector editing.
- **Preset Conformance (`color.preset.json`):** A shareable preset is strictly pure declarative JSON (zero executable user code) declaring at least one valid mode (`scheme` + `default`), complete tokens for its declared `standard` floor (`"shadcn"` for Marketplace packs), cycle-free aliases, valid `oklch()` literals, and passing WCAG AA core contrast metadata across all declared modes.

## 4. Reference Input & Compiled Outputs

### 4.1 Reference Input (`design-system/color.config.ts` — 100% Unbranded, 4 Runtime Modes + 2 Scopes)

TypeScript

# 

```
import type { ColorConfig } from "@satisium/design-core"; // Optional devDependency type-only import (zero runtime deps)

export default {
  preset: "neutral",                 // Merge order: preset -> extends -> local -> scopes
  // extends: "../org-color.config.ts",
  standard: "shadcn",                // "shadcn" | "minimal" | "none" | CustomStandardContract
  target: "react",                   // "react" | "vue" | "svelte" | "astro" | "solid" | "html"
  scopeMode: "selectors",            // "selectors" (safe universal default) | "scope" (opt-in @scope)
  modeStrategy: "class",             // "class" | "media" | "auto" (next-themes compatible out of the box)
  baseScope: "app",
  packs: ["status"],                 // Optional additive packs: "status" | "charts" | "sidebar" | "scrim"
  adapters: {
    tailwindV4: {
      enabled: true,                 // Emits separate `color.tailwind.css`
      lockPalette: true,             // Strips default bg-zinc-*/slate-* palettes
      allowBlackWhiteScrims: true,   // Set false if enforcing strict semantic `scrim` pack only
    },
  },

  /* Generalized 1..N Runtime Modes (1 = single-theme, 2 = light/dark, 3+ = multi-theme) */
  modes: {
    light: { scheme: "light", default: true, invertTo: "dark", prefersColorScheme: "light" },
    sepia: { scheme: "light", extendsMode: "light", invertTo: "dark" },
    dark:  { scheme: "dark", invertTo: "light", prefersColorScheme: "dark" },
    dim:   { scheme: "dark", extendsMode: "dark", invertTo: "light" },
  },

  /* Shared Semantic Tokens (Omitted mode keys inherit cleanly via `extendsMode`) */
  tokens: {
    background: {
      light: "oklch(0.985 0 0)",
      sepia: "oklch(0.955 0.022 82)",
      dark:  "oklch(0.135 0 0)",
      dim:   "oklch(0.205 0.015 260)",
    },
    foreground: {
      light: "oklch(0.145 0 0)",
      sepia: "oklch(0.210 0.025 70)",
      dark:  "oklch(0.965 0 0)",
      dim:   "oklch(0.940 0.008 260)",
    },
    card: {
      light: "oklch(1.000 0 0)",
      sepia: "oklch(0.972 0.018 82)",
      dark:  "oklch(0.165 0 0)",
      dim:   "oklch(0.235 0.016 260)",
    },
    "card-foreground":    { alias: "foreground" },
    popover:              { alias: "card" },
    "popover-foreground": { alias: "foreground" },
    primary: {
      light: "oklch(0.180 0 0)",
      dark:  "oklch(0.965 0 0)",
    },
    "primary-foreground": {
      light: "oklch(0.985 0 0)",
      dark:  "oklch(0.145 0 0)",
    },
    secondary: {
      light: "oklch(0.945 0 0)",
      sepia: "oklch(0.915 0.024 80)",
      dark:  "oklch(0.220 0 0)",
      dim:   "oklch(0.275 0.018 260)",
    },
    "secondary-foreground": { alias: "foreground" },
    muted:                  { alias: "secondary" },
    "muted-foreground": {
      light: "oklch(0.460 0 0)",
      sepia: "oklch(0.450 0.024 72)",
      dark:  "oklch(0.680 0 0)",
      dim:   "oklch(0.710 0.012 260)",
    },
    accent:              { alias: "secondary" },
    "accent-foreground": { alias: "foreground" },
    destructive: {
      light: "oklch(0.577 0.245 27.325)",
      dark:  "oklch(0.637 0.237 25.331)",
    },
    "destructive-foreground": {
      light: "oklch(0.985 0 0)",
      dark:  "oklch(0.985 0 0)",
    },
    border: {
      light: "oklch(0.895 0 0)",
      sepia: "oklch(0.855 0.024 80)",
      dark:  "oklch(0.265 0 0)",
      dim:   "oklch(0.320 0.018 260)",
    },
    input: { alias: "border" },
    ring:  { alias: "primary" },
  },

  /* Surface Scopes (Cross-Group Mode Parity + Exclusive Tokens + Optional Path Guards) */
  scopes: {
    app: {
      paths: ["src/app/(app)/**", "src/components/app/**"],
      exclusiveTokens: {
        "rail-bg": {
          light: "oklch(0.965 0 0)",
          sepia: "oklch(0.935 0.024 82)",
          dark:  "oklch(0.115 0 0)",
          dim:   "oklch(0.180 0.015 260)",
        },
      },
    },
    landing: {
      paths: ["src/app/(marketing)/**", "src/components/landing/**"],
      tokens: {
        primary: {
          light: "oklch(0.640 0.215 35.9)",
          dark:  "oklch(0.655 0.215 35.9)",
        },
        "primary-foreground": {
          light: "oklch(0.985 0 0)",
          dark:  "oklch(0.985 0 0)",
        },
      },
      exclusiveTokens: {
        "hero-glow": {
          light: "oklch(0.640 0.215 35.9 / 0.14)",
          dark:  "oklch(0.655 0.215 35.9 / 0.24)",
        },
      },
    },
  },
} satisfies ColorConfig;
```

### 4.2 Reference Core Compiled CSS (`src/styles/color/color.generated.css` — Default Safe `scopeMode: "selectors"`)

CSS

# 

```
/* ============================================================================
 * COLOR CONTRACT MANIFEST (Color Engine v1.6 — Do Not Edit)
 * Layers:    @layer color.base, color.safety (Pure W3C CSS — zero host coupling)
 * Preset:    neutral (standard: shadcn | emit: selectors | strategy: class)
 * Modes:     light (default, light), sepia (light), dark (dark), dim (dark) + invert
 * Scopes:    data-color-scope="app | landing"
 * Shared:    background, foreground, card, popover, primary, secondary, muted,
 *            accent, destructive, border, input, ring (+ -foreground pairs)
 * Scope "app" ONLY:     rail-bg
 * Scope "landing" ONLY: hero-glow
 * Rules:     Use semantic CSS vars / mapped Tailwind utilities ONLY. NEVER write raw
 *            #hex, rgb(), hsl(), oklch(), Tailwind palettes (bg-zinc-*), bare bg-white/
 *            text-black, or manual dark:* color overrides. Never cross scope tokens.
 * ============================================================================ */

@layer color.base, color.safety;

@layer color.base {
  /* 0. Dead-Variable Elimination — Invariant Tokens Identical Across All (Scope, Mode) Cells */
  :root {
    --card-foreground: var(--foreground);
    --popover: var(--card);
    --popover-foreground: var(--foreground);
    --secondary-foreground: var(--foreground);
    --muted: var(--secondary);
    --accent: var(--secondary);
    --accent-foreground: var(--foreground);
    --destructive-foreground: oklch(0.985 0 0);
    --input: var(--border);
    --ring: var(--primary);
  }

  /* 1. Tier 1 — Base Scope ("app") + Default Mode ("light") [Specificity: 0,1,0] */
  :root,
  [data-color-scope="app"] {
    color-scheme: light;
    --background: oklch(0.985 0 0);
    --foreground: oklch(0.145 0 0);
    --card: oklch(1.000 0 0);
    --primary: oklch(0.180 0 0);
    --primary-foreground: oklch(0.985 0 0);
    --secondary: oklch(0.945 0 0);
    --muted-foreground: oklch(0.460 0 0);
    --destructive: oklch(0.577 0.245 27.325);
    --border: oklch(0.895 0 0);
    --rail-bg: oklch(0.965 0 0);
    --hero-glow: initial;
  }

  /* 2. Tier 2 — Secondary Scope ("landing") + Default Mode ("light") [Specificity: 0,1,0] */
  [data-color-scope="landing"] {
    color-scheme: light;
    --background: oklch(0.985 0 0);
    --foreground: oklch(0.145 0 0);
    --card: oklch(1.000 0 0);
    --primary: oklch(0.640 0.215 35.9);
    --primary-foreground: oklch(0.985 0 0);
    --secondary: oklch(0.945 0 0);
    --muted-foreground: oklch(0.460 0 0);
    --destructive: oklch(0.577 0.245 27.325);
    --border: oklch(0.895 0 0);
    --hero-glow: oklch(0.640 0.215 35.9 / 0.14);
    --rail-bg: initial;
  }

  /* 3. Tier 3 — Explicit Runtime Modes on Root / Base Scope ("app")
   *    Root theme selectors (.M, [data-theme="M"]) emit BEFORE subtree overrides ([data-color-mode="M"])
   *    so single-level subtree overrides inside an explicit root theme win by CSS source order. */
  :is(.light, [data-theme="light"]),
  :is(.light, [data-theme="light"]) [data-color-scope="app"],
  [data-color-scope="app"]:is(.light, [data-theme="light"]) {
    color-scheme: light;
    --background: oklch(0.985 0 0);
    --foreground: oklch(0.145 0 0);
    --card: oklch(1.000 0 0);
    --primary: oklch(0.180 0 0);
    --primary-foreground: oklch(0.985 0 0);
    --secondary: oklch(0.945 0 0);
    --muted-foreground: oklch(0.460 0 0);
    --destructive: oklch(0.577 0.245 27.325);
    --border: oklch(0.895 0 0);
    --rail-bg: oklch(0.965 0 0);
    --hero-glow: initial;
  }

  :is(.sepia, [data-theme="sepia"]),
  :is(.sepia, [data-theme="sepia"]) [data-color-scope="app"],
  [data-color-scope="app"]:is(.sepia, [data-theme="sepia"]) {
    color-scheme: light;
    --background: oklch(0.955 0.022 82);
    --foreground: oklch(0.210 0.025 70);
    --card: oklch(0.972 0.018 82);
    --primary: oklch(0.180 0 0);
    --primary-foreground: oklch(0.985 0 0);
    --secondary: oklch(0.915 0.024 80);
    --muted-foreground: oklch(0.450 0.024 72);
    --destructive: oklch(0.577 0.245 27.325);
    --border: oklch(0.855 0.024 80);
    --rail-bg: oklch(0.935 0.024 82);
    --hero-glow: initial;
  }

  :is(.dark, [data-theme="dark"]),
  :is(.dark, [data-theme="dark"]) [data-color-scope="app"],
  [data-color-scope="app"]:is(.dark, [data-theme="dark"]) {
    color-scheme: dark;
    --background: oklch(0.135 0 0);
    --foreground: oklch(0.965 0 0);
    --card: oklch(0.165 0 0);
    --primary: oklch(0.965 0 0);
    --primary-foreground: oklch(0.145 0 0);
    --secondary: oklch(0.220 0 0);
    --muted-foreground: oklch(0.680 0 0);
    --destructive: oklch(0.637 0.237 25.331);
    --border: oklch(0.265 0 0);
    --rail-bg: oklch(0.115 0 0);
    --hero-glow: initial;
  }

  :is(.dim, [data-theme="dim"]),
  :is(.dim, [data-theme="dim"]) [data-color-scope="app"],
  [data-color-scope="app"]:is(.dim, [data-theme="dim"]) {
    color-scheme: dark;
    --background: oklch(0.205 0.015 260);
    --foreground: oklch(0.940 0.008 260);
    --card: oklch(0.235 0.016 260);
    --primary: oklch(0.965 0 0);
    --primary-foreground: oklch(0.145 0 0);
    --secondary: oklch(0.275 0.018 260);
    --muted-foreground: oklch(0.710 0.012 260);
    --destructive: oklch(0.637 0.237 25.331);
    --border: oklch(0.320 0.018 260);
    --rail-bg: oklch(0.180 0.015 260);
    --hero-glow: initial;
  }

  /* Tier 3b — Subtree Mode Overrides ([data-color-mode="M"]) Follow Root Theme Selectors */
  [data-color-mode="light"],
  [data-color-mode="light"] [data-color-scope="app"],
  [data-color-scope="app"][data-color-mode="light"] {
    color-scheme: light;
    --background: oklch(0.985 0 0);
    --foreground: oklch(0.145 0 0);
    --card: oklch(1.000 0 0);
    --primary: oklch(0.180 0 0);
    --primary-foreground: oklch(0.985 0 0);
    --secondary: oklch(0.945 0 0);
    --muted-foreground: oklch(0.460 0 0);
    --destructive: oklch(0.577 0.245 27.325);
    --border: oklch(0.895 0 0);
    --rail-bg: oklch(0.965 0 0);
    --hero-glow: initial;
  }

  [data-color-mode="sepia"],
  [data-color-mode="sepia"] [data-color-scope="app"],
  [data-color-scope="app"][data-color-mode="sepia"] {
    color-scheme: light;
    --background: oklch(0.955 0.022 82);
    --foreground: oklch(0.210 0.025 70);
    --card: oklch(0.972 0.018 82);
    --primary: oklch(0.180 0 0);
    --primary-foreground: oklch(0.985 0 0);
    --secondary: oklch(0.915 0.024 80);
    --muted-foreground: oklch(0.450 0.024 72);
    --destructive: oklch(0.577 0.245 27.325);
    --border: oklch(0.855 0.024 80);
    --rail-bg: oklch(0.935 0.024 82);
    --hero-glow: initial;
  }

  [data-color-mode="dark"],
  [data-color-mode="dark"] [data-color-scope="app"],
  [data-color-scope="app"][data-color-mode="dark"] {
    color-scheme: dark;
    --background: oklch(0.135 0 0);
    --foreground: oklch(0.965 0 0);
    --card: oklch(0.165 0 0);
    --primary: oklch(0.965 0 0);
    --primary-foreground: oklch(0.145 0 0);
    --secondary: oklch(0.220 0 0);
    --muted-foreground: oklch(0.680 0 0);
    --destructive: oklch(0.637 0.237 25.331);
    --border: oklch(0.265 0 0);
    --rail-bg: oklch(0.115 0 0);
    --hero-glow: initial;
  }

  [data-color-mode="dim"],
  [data-color-mode="dim"] [data-color-scope="app"],
  [data-color-scope="app"][data-color-mode="dim"] {
    color-scheme: dark;
    --background: oklch(0.205 0.015 260);
    --foreground: oklch(0.940 0.008 260);
    --card: oklch(0.235 0.016 260);
    --primary: oklch(0.965 0 0);
    --primary-foreground: oklch(0.145 0 0);
    --secondary: oklch(0.275 0.018 260);
    --muted-foreground: oklch(0.710 0.012 260);
    --destructive: oklch(0.637 0.237 25.331);
    --border: oklch(0.320 0.018 260);
    --rail-bg: oklch(0.180 0.015 260);
    --hero-glow: initial;
  }

  /* 4. Tier 4 — Explicit Runtime Modes + Secondary Scope ("landing") [Specificity: 0,2,0]
   *    Root theme selectors emit BEFORE subtree overrides so <html class="dark"><section data-color-mode="light"><div data-color-scope="landing"> wins cleanly. */
  :is(.light, [data-theme="light"]) [data-color-scope="landing"],
  [data-color-scope="landing"] :is(.light, [data-theme="light"]):not([data-color-scope]),
  [data-color-scope="landing"]:is(.light, [data-theme="light"]) {
    color-scheme: light;
    --background: oklch(0.985 0 0);
    --foreground: oklch(0.145 0 0);
    --card: oklch(1.000 0 0);
    --primary: oklch(0.640 0.215 35.9);
    --primary-foreground: oklch(0.985 0 0);
    --secondary: oklch(0.945 0 0);
    --muted-foreground: oklch(0.460 0 0);
    --destructive: oklch(0.577 0.245 27.325);
    --border: oklch(0.895 0 0);
    --hero-glow: oklch(0.640 0.215 35.9 / 0.14);
    --rail-bg: initial;
  }

  :is(.sepia, [data-theme="sepia"]) [data-color-scope="landing"],
  [data-color-scope="landing"] :is(.sepia, [data-theme="sepia"]):not([data-color-scope]),
  [data-color-scope="landing"]:is(.sepia, [data-theme="sepia"]) {
    color-scheme: light;
    --background: oklch(0.955 0.022 82);
    --foreground: oklch(0.210 0.025 70);
    --card: oklch(0.972 0.018 82);
    --primary: oklch(0.640 0.215 35.9);
    --primary-foreground: oklch(0.985 0 0);
    --secondary: oklch(0.915 0.024 80);
    --muted-foreground: oklch(0.450 0.024 72);
    --destructive: oklch(0.577 0.245 27.325);
    --border: oklch(0.855 0.024 80);
    --hero-glow: oklch(0.640 0.215 35.9 / 0.14);
    --rail-bg: initial;
  }

  :is(.dark, [data-theme="dark"]) [data-color-scope="landing"],
  [data-color-scope="landing"] :is(.dark, [data-theme="dark"]):not([data-color-scope]),
  [data-color-scope="landing"]:is(.dark, [data-theme="dark"]) {
    color-scheme: dark;
    --background: oklch(0.135 0 0);
    --foreground: oklch(0.965 0 0);
    --card: oklch(0.165 0 0);
    --primary: oklch(0.655 0.215 35.9);
    --primary-foreground: oklch(0.985 0 0);
    --secondary: oklch(0.220 0 0);
    --muted-foreground: oklch(0.680 0 0);
    --destructive: oklch(0.637 0.237 25.331);
    --border: oklch(0.265 0 0);
    --hero-glow: oklch(0.655 0.215 35.9 / 0.24);
    --rail-bg: initial;
  }

  :is(.dim, [data-theme="dim"]) [data-color-scope="landing"],
  [data-color-scope="landing"] :is(.dim, [data-theme="dim"]):not([data-color-scope]),
  [data-color-scope="landing"]:is(.dim, [data-theme="dim"]) {
    color-scheme: dark;
    --background: oklch(0.205 0.015 260);
    --foreground: oklch(0.940 0.008 260);
    --card: oklch(0.235 0.016 260);
    --primary: oklch(0.655 0.215 35.9);
    --primary-foreground: oklch(0.985 0 0);
    --secondary: oklch(0.275 0.018 260);
    --muted-foreground: oklch(0.710 0.012 260);
    --destructive: oklch(0.637 0.237 25.331);
    --border: oklch(0.320 0.018 260);
    --hero-glow: oklch(0.655 0.215 35.9 / 0.24);
    --rail-bg: initial;
  }

  /* Tier 4b — Subtree Mode Overrides + Secondary Scope ("landing") Follow Root Theme Selectors */
  [data-color-mode="light"] [data-color-scope="landing"],
  [data-color-scope="landing"] [data-color-mode="light"]:not([data-color-scope]),
  [data-color-scope="landing"][data-color-mode="light"] {
    color-scheme: light;
    --background: oklch(0.985 0 0);
    --foreground: oklch(0.145 0 0);
    --card: oklch(1.000 0 0);
    --primary: oklch(0.640 0.215 35.9);
    --primary-foreground: oklch(0.985 0 0);
    --secondary: oklch(0.945 0 0);
    --muted-foreground: oklch(0.460 0 0);
    --destructive: oklch(0.577 0.245 27.325);
    --border: oklch(0.895 0 0);
    --hero-glow: oklch(0.640 0.215 35.9 / 0.14);
    --rail-bg: initial;
  }

  [data-color-mode="sepia"] [data-color-scope="landing"],
  [data-color-scope="landing"] [data-color-mode="sepia"]:not([data-color-scope]),
  [data-color-scope="landing"][data-color-mode="sepia"] {
    color-scheme: light;
    --background: oklch(0.955 0.022 82);
    --foreground: oklch(0.210 0.025 70);
    --card: oklch(0.972 0.018 82);
    --primary: oklch(0.640 0.215 35.9);
    --primary-foreground: oklch(0.985 0 0);
    --secondary: oklch(0.915 0.024 80);
    --muted-foreground: oklch(0.450 0.024 72);
    --destructive: oklch(0.577 0.245 27.325);
    --border: oklch(0.855 0.024 80);
    --hero-glow: oklch(0.640 0.215 35.9 / 0.14);
    --rail-bg: initial;
  }

  [data-color-mode="dark"] [data-color-scope="landing"],
  [data-color-scope="landing"] [data-color-mode="dark"]:not([data-color-scope]),
  [data-color-scope="landing"][data-color-mode="dark"] {
    color-scheme: dark;
    --background: oklch(0.135 0 0);
    --foreground: oklch(0.965 0 0);
    --card: oklch(0.165 0 0);
    --primary: oklch(0.655 0.215 35.9);
    --primary-foreground: oklch(0.985 0 0);
    --secondary: oklch(0.220 0 0);
    --muted-foreground: oklch(0.680 0 0);
    --destructive: oklch(0.637 0.237 25.331);
    --border: oklch(0.265 0 0);
    --hero-glow: oklch(0.655 0.215 35.9 / 0.24);
    --rail-bg: initial;
  }

  [data-color-mode="dim"] [data-color-scope="landing"],
  [data-color-scope="landing"] [data-color-mode="dim"]:not([data-color-scope]),
  [data-color-scope="landing"][data-color-mode="dim"] {
    color-scheme: dark;
    --background: oklch(0.205 0.015 260);
    --foreground: oklch(0.940 0.008 260);
    --card: oklch(0.235 0.016 260);
    --primary: oklch(0.655 0.215 35.9);
    --primary-foreground: oklch(0.985 0 0);
    --secondary: oklch(0.275 0.018 260);
    --muted-foreground: oklch(0.710 0.012 260);
    --destructive: oklch(0.637 0.237 25.331);
    --border: oklch(0.320 0.018 260);
    --hero-glow: oklch(0.655 0.215 35.9 / 0.24);
    --rail-bg: initial;
  }

  /* 5. Tier 5 — Deterministic Subtree Inversion ([data-color-mode="invert"])
   *    5a Default-root invert -> 5b Root-theme invert -> 5c Subtree-override invert */
  :where(:root:not(.sepia, .dark, .dim, [data-theme], [data-color-mode])) [data-color-mode="invert"]:not([data-color-scope]),
  :where(:root:not(.sepia, .dark, .dim, [data-theme], [data-color-mode])) [data-color-scope="app"][data-color-mode="invert"],
  :is(.light, .sepia, [data-theme="light"], [data-theme="sepia"]) [data-color-mode="invert"]:not([data-color-scope]),
  :is(.light, .sepia, [data-theme="light"], [data-theme="sepia"]) [data-color-scope="app"][data-color-mode="invert"] {
    /* default / root light / sepia -> invertTo: "dark" (app) */
    color-scheme: dark;
    --background: oklch(0.135 0 0);
    --foreground: oklch(0.965 0 0);
    --card: oklch(0.165 0 0);
    --primary: oklch(0.965 0 0);
    --primary-foreground: oklch(0.145 0 0);
    --secondary: oklch(0.220 0 0);
    --muted-foreground: oklch(0.680 0 0);
    --destructive: oklch(0.637 0.237 25.331);
    --border: oklch(0.265 0 0);
    --rail-bg: oklch(0.115 0 0);
    --hero-glow: initial;
  }

  :where(:root:not(.sepia, .dark, .dim, [data-theme], [data-color-mode])) [data-color-scope="landing"] [data-color-mode="invert"]:not([data-color-scope]),
  :where(:root:not(.sepia, .dark, .dim, [data-theme], [data-color-mode])) [data-color-scope="landing"][data-color-mode="invert"],
  :is(.light, .sepia, [data-theme="light"], [data-theme="sepia"]) [data-color-scope="landing"] [data-color-mode="invert"]:not([data-color-scope]),
  [data-color-scope="landing"] :is(.light, .sepia, [data-theme="light"], [data-theme="sepia"]) [data-color-mode="invert"]:not([data-color-scope]),
  :is(.light, .sepia, [data-theme="light"], [data-theme="sepia"]) [data-color-scope="landing"][data-color-mode="invert"] {
    /* default / root light / sepia -> invertTo: "dark" (landing — preserves --hero-glow & landing primary) */
    color-scheme: dark;
    --background: oklch(0.135 0 0);
    --foreground: oklch(0.965 0 0);
    --card: oklch(0.165 0 0);
    --primary: oklch(0.655 0.215 35.9);
    --primary-foreground: oklch(0.985 0 0);
    --secondary: oklch(0.220 0 0);
    --muted-foreground: oklch(0.680 0 0);
    --destructive: oklch(0.637 0.237 25.331);
    --border: oklch(0.265 0 0);
    --hero-glow: oklch(0.655 0.215 35.9 / 0.24);
    --rail-bg: initial;
  }

  :is(.dark, .dim, [data-theme="dark"], [data-theme="dim"]) [data-color-mode="invert"]:not([data-color-scope]),
  :is(.dark, .dim, [data-theme="dark"], [data-theme="dim"]) [data-color-scope="app"][data-color-mode="invert"] {
    /* root dark / dim -> invertTo: "light" (app — also beats default-root invert for local double-inversion) */
    color-scheme: light;
    --background: oklch(0.985 0 0);
    --foreground: oklch(0.145 0 0);
    --card: oklch(1.000 0 0);
    --primary: oklch(0.180 0 0);
    --primary-foreground: oklch(0.985 0 0);
    --secondary: oklch(0.945 0 0);
    --muted-foreground: oklch(0.460 0 0);
    --destructive: oklch(0.577 0.245 27.325);
    --border: oklch(0.895 0 0);
    --rail-bg: oklch(0.965 0 0);
    --hero-glow: initial;
  }

  :is(.dark, .dim, [data-theme="dark"], [data-theme="dim"]) [data-color-scope="landing"] [data-color-mode="invert"]:not([data-color-scope]),
  [data-color-scope="landing"] :is(.dark, .dim, [data-theme="dark"], [data-theme="dim"]) [data-color-mode="invert"]:not([data-color-scope]),
  :is(.dark, .dim, [data-theme="dark"], [data-theme="dim"]) [data-color-scope="landing"][data-color-mode="invert"] {
    /* root dark / dim -> invertTo: "light" (landing — preserves --hero-glow & landing primary) */
    color-scheme: light;
    --background: oklch(0.985 0 0);
    --foreground: oklch(0.145 0 0);
    --card: oklch(1.000 0 0);
    --primary: oklch(0.640 0.215 35.9);
    --primary-foreground: oklch(0.985 0 0);
    --secondary: oklch(0.945 0 0);
    --muted-foreground: oklch(0.460 0 0);
    --destructive: oklch(0.577 0.245 27.325);
    --border: oklch(0.895 0 0);
    --hero-glow: oklch(0.640 0.215 35.9 / 0.14);
    --rail-bg: initial;
  }

  /* Tier 5c — Subtree-Override Invert Always Follows Root-Theme Invert */
  :is([data-color-mode="light"], [data-color-mode="sepia"]) [data-color-mode="invert"]:not([data-color-scope]),
  :is([data-color-mode="light"], [data-color-mode="sepia"]) [data-color-scope="app"][data-color-mode="invert"] {
    /* subtree light / sepia -> invertTo: "dark" (app — wins over root dark inside <html class="dark"><section data-color-mode="light"><div data-color-mode="invert">) */
    color-scheme: dark;
    --background: oklch(0.135 0 0);
    --foreground: oklch(0.965 0 0);
    --card: oklch(0.165 0 0);
    --primary: oklch(0.965 0 0);
    --primary-foreground: oklch(0.145 0 0);
    --secondary: oklch(0.220 0 0);
    --muted-foreground: oklch(0.680 0 0);
    --destructive: oklch(0.637 0.237 25.331);
    --border: oklch(0.265 0 0);
    --rail-bg: oklch(0.115 0 0);
    --hero-glow: initial;
  }

  :is([data-color-mode="light"], [data-color-mode="sepia"]) [data-color-scope="landing"] [data-color-mode="invert"]:not([data-color-scope]),
  [data-color-scope="landing"] :is([data-color-mode="light"], [data-color-mode="sepia"]) [data-color-mode="invert"]:not([data-color-scope]),
  :is([data-color-mode="light"], [data-color-mode="sepia"]) [data-color-scope="landing"][data-color-mode="invert"] {
    /* subtree light / sepia -> invertTo: "dark" (landing) */
    color-scheme: dark;
    --background: oklch(0.135 0 0);
    --foreground: oklch(0.965 0 0);
    --card: oklch(0.165 0 0);
    --primary: oklch(0.655 0.215 35.9);
    --primary-foreground: oklch(0.985 0 0);
    --secondary: oklch(0.220 0 0);
    --muted-foreground: oklch(0.680 0 0);
    --destructive: oklch(0.637 0.237 25.331);
    --border: oklch(0.265 0 0);
    --hero-glow: oklch(0.655 0.215 35.9 / 0.24);
    --rail-bg: initial;
  }

  :is([data-color-mode="dark"], [data-color-mode="dim"]) [data-color-mode="invert"]:not([data-color-scope]),
  :is([data-color-mode="dark"], [data-color-mode="dim"]) [data-color-scope="app"][data-color-mode="invert"] {
    /* subtree dark / dim -> invertTo: "light" (app) */
    color-scheme: light;
    --background: oklch(0.985 0 0);
    --foreground: oklch(0.145 0 0);
    --card: oklch(1.000 0 0);
    --primary: oklch(0.180 0 0);
    --primary-foreground: oklch(0.985 0 0);
    --secondary: oklch(0.945 0 0);
    --muted-foreground: oklch(0.460 0 0);
    --destructive: oklch(0.577 0.245 27.325);
    --border: oklch(0.895 0 0);
    --rail-bg: oklch(0.965 0 0);
    --hero-glow: initial;
  }

  :is([data-color-mode="dark"], [data-color-mode="dim"]) [data-color-scope="landing"] [data-color-mode="invert"]:not([data-color-scope]),
  [data-color-scope="landing"] :is([data-color-mode="dark"], [data-color-mode="dim"]) [data-color-mode="invert"]:not([data-color-scope]),
  :is([data-color-mode="dark"], [data-color-mode="dim"]) [data-color-scope="landing"][data-color-mode="invert"] {
    /* subtree dark / dim -> invertTo: "light" (landing) */
    color-scheme: light;
    --background: oklch(0.985 0 0);
    --foreground: oklch(0.145 0 0);
    --card: oklch(1.000 0 0);
    --primary: oklch(0.640 0.215 35.9);
    --primary-foreground: oklch(0.985 0 0);
    --secondary: oklch(0.945 0 0);
    --muted-foreground: oklch(0.460 0 0);
    --destructive: oklch(0.577 0.245 27.325);
    --border: oklch(0.895 0 0);
    --hero-glow: oklch(0.640 0.215 35.9 / 0.14);
    --rail-bg: initial;
  }
}

/* 6. Per-Cell Deterministic High-Contrast Safety (Zero !important, Zero var() Cycles, Deduplicated per Tier) */
@layer color.safety {
  @media (prefers-contrast: more) {
    /* 6a. Root theme selectors emit BEFORE subtree override selectors */
    :root,
    :is(.light, [data-theme="light"]) {
      --muted-foreground: oklch(0.365 0 0);  /* >= 7.0:1 vs oklch(0.985 0 0) */
      --border: oklch(0.625 0 0);            /* >= 3.0:1 vs oklch(0.985 0 0) */
      --input: oklch(0.625 0 0);
    }

    :is(.sepia, [data-theme="sepia"]) {
      --muted-foreground: oklch(0.340 0.024 72);
      --border: oklch(0.595 0.024 80);
      --input: oklch(0.595 0.024 80);
    }

    :is(.dark, [data-theme="dark"]) {
      --muted-foreground: oklch(0.790 0 0);  /* >= 7.0:1 vs oklch(0.135 0 0) */
      --border: oklch(0.515 0 0);            /* >= 3.0:1 vs oklch(0.135 0 0) */
      --input: oklch(0.515 0 0);
    }

    :is(.dim, [data-theme="dim"]) {
      --muted-foreground: oklch(0.835 0.012 260);
      --border: oklch(0.560 0.018 260);
      --input: oklch(0.560 0.018 260);
    }

    /* 6b. Subtree mode overrides ([data-color-mode="M"]) follow root theme selectors */
    [data-color-mode="light"] {
      --muted-foreground: oklch(0.365 0 0);
      --border: oklch(0.625 0 0);
      --input: oklch(0.625 0 0);
    }

    [data-color-mode="sepia"] {
      --muted-foreground: oklch(0.340 0.024 72);
      --border: oklch(0.595 0.024 80);
      --input: oklch(0.595 0.024 80);
    }

    [data-color-mode="dark"] {
      --muted-foreground: oklch(0.790 0 0);
      --border: oklch(0.515 0 0);
      --input: oklch(0.515 0 0);
    }

    [data-color-mode="dim"] {
      --muted-foreground: oklch(0.835 0.012 260);
      --border: oklch(0.560 0.018 260);
      --input: oklch(0.560 0.018 260);
    }

    /* 6c. Root-theme invert -> 6d. Subtree-override invert */
    :where(:root:not(.sepia, .dark, .dim, [data-theme], [data-color-mode])) [data-color-mode="invert"],
    :is(.light, .sepia, [data-theme="light"], [data-theme="sepia"]) [data-color-mode="invert"] {
      --muted-foreground: oklch(0.790 0 0);
      --border: oklch(0.515 0 0);
      --input: oklch(0.515 0 0);
    }

    :is(.dark, .dim, [data-theme="dark"], [data-theme="dim"]) [data-color-mode="invert"] {
      --muted-foreground: oklch(0.365 0 0);
      --border: oklch(0.625 0 0);
      --input: oklch(0.625 0 0);
    }

    :is([data-color-mode="light"], [data-color-mode="sepia"]) [data-color-mode="invert"] {
      --muted-foreground: oklch(0.790 0 0);
      --border: oklch(0.515 0 0);
      --input: oklch(0.515 0 0);
    }

    :is([data-color-mode="dark"], [data-color-mode="dim"]) [data-color-mode="invert"] {
      --muted-foreground: oklch(0.365 0 0);
      --border: oklch(0.625 0 0);
      --input: oklch(0.625 0 0);
    }
  }

  @media (forced-colors: active) {
    :root,
    [data-color-scope],
    [data-color-mode] {
      --border: CanvasText;
      --ring: Highlight;
    }
  }
}
```

*(Note: When `modeStrategy` is `"media"` or `"auto"`, the compiler emits `@media (prefers-color-scheme: dark)` blocks using `:where(:root:not(.light, .sepia, .dim, [data-theme], [data-color-mode]))` directly after Tier 2 and inside Tier 5 so OS preferences apply automatically without overriding explicit user theme choices. When only **1 mode** is declared, Tiers 3, 4, and 5 are omitted completely—emitting zero unused CSS.)*

### 4.3 Opt-In Modern `@scope` Emission (`scopeMode: "scope"`)

For greenfield applications targeting modern Baseline 2026+ browsers only, setting `scopeMode: "scope"` replaces Tiers 3–5 with native CSS donut `@scope` blocks—solving arbitrary N-level alternating mode and scope nesting (`<html class="dark"> → <section data-color-mode="sepia"> → <div data-color-scope="landing">`) with zero specificity ties:

CSS

# 

```
/* Native Donut Boundary: Mode M stops cleanly at any nested explicit mode or theme override */
@scope (:is(.sepia, [data-theme="sepia"], [data-color-mode="sepia"])) to (:is([data-color-mode], [data-theme])) {
  :scope { /* (app, sepia) */ }
  [data-color-scope="landing"] { /* (landing, sepia) */ }
}
```

### 4.4 Machine-Readable Checker Sidecar (`src/styles/color/color.contract.json`)

Emitted alongside `color.generated.css` so `scripts/check-design-contract.mjs` reads exact contract rules via `JSON.parse()` in under 2ms with zero TypeScript parsing:

JSON

# 

```
{
  "contractVersion": 1,
  "socket": "color",
  "specVersion": "1.6",
  "standard": "shadcn",
  "modes": ["light", "sepia", "dark", "dim"],
  "invertEnabled": true,
  "tailwindV4Enabled": true,
  "allowBlackWhiteScrims": true,
  "scopes": {
    "app": {
      "paths": ["src/app/(app)/**", "src/components/app/**"],
      "exclusiveTokens": ["rail-bg"]
    },
    "landing": {
      "paths": ["src/app/(marketing)/**", "src/components/landing/**"],
      "exclusiveTokens": ["hero-glow"]
    }
  },
  "ignorePaths": [
    "**/emails/**",
    "**/opengraph-image.*",
    "**/*.test.*",
    "design-system/**",
    "styles/color/color.generated.*",
    "src/styles/color/color.generated.*",
    "styles/surface.css",
    "src/styles/surface.css"
  ]
}
```

### 4.5 Optional Host Adapter (`src/styles/color/color.tailwind.css`) & Host Wiring

CSS

# 

```
/* Optional Tailwind v4 Adapter — Color Engine v1.6 */
@theme inline {
  /* Lock out arbitrary Tailwind color palettes (bg-zinc-*, text-slate-*) */
  --color-*: initial;
  --color-transparent: transparent;
  --color-current: currentColor;
  --color-black: #000000;
  --color-white: #ffffff;

  /* Semantic Shared Floor */
  --color-background: var(--background);
  --color-foreground: var(--foreground);
  --color-card: var(--card);
  --color-card-foreground: var(--card-foreground);
  --color-popover: var(--popover);
  --color-popover-foreground: var(--popover-foreground);
  --color-primary: var(--primary);
  --color-primary-foreground: var(--primary-foreground);
  --color-secondary: var(--secondary);
  --color-secondary-foreground: var(--secondary-foreground);
  --color-muted: var(--muted);
  --color-muted-foreground: var(--muted-foreground);
  --color-accent: var(--accent);
  --color-accent-foreground: var(--accent-foreground);
  --color-destructive: var(--destructive);
  --color-destructive-foreground: var(--destructive-foreground);
  --color-border: var(--border);
  --color-input: var(--input);
  --color-ring: var(--ring);

  /* Scope-Exclusive Tokens (Cross-scope path usage enforced via color.contract.json) */
  --color-rail-bg: var(--rail-bg);
  --color-hero-glow: var(--hero-glow);
}
```

The **host application** wires master cascade order once on line 1 of `src/styles/globals.css` (automated by `npx satisium init`, or pasted from `shadcn add` `docs` output):

CSS

# 

```
@layer theme, base, surface, color.base, type.base, type.role, motion.base, components, color.safety, type.safety, motion.safety, utilities;
@import "tailwindcss";
@import "./surface.css";
@import "./color/color.generated.css";
@import "./color/color.tailwind.css";
```

In Next.js, standard `next-themes` switches seamlessly across all compiled modes with zero custom runtime adapters:

TypeScript

# 

```
<ThemeProvider attribute="class" defaultTheme="light" themes={["light", "sepia", "dark", "dim"]}>
  {children}
</ThemeProvider>
```

## 5. Deterministic AI Governance (Three-Ring Anti-Drift Loop)

### 5.1 Ring 1 — Zero-Duplication Skill Rule (`~/.agents/skills/color/SKILL.md`)

Markdown

# 

```
---
name: color
description: Always activate when styling backgrounds, text colors, borders, themes, dark/multi-mode panels, or inverted surfaces.
---

Before adding or editing any color styling:
1. Read lines 1-20 (the Color Contract Manifest) of `styles/color/color.generated.css` (or `src/styles/color/color.generated.css`).
2. Use ONLY registered semantic CSS variables (`var(--card)`, `var(--muted-foreground)`) or their mapped Tailwind classes (`bg-card`, `text-muted-foreground`, `border-border`).
3. Never write raw `#hex`, `rgb()`, `hsl()`, or `oklch()` literals, unregistered Tailwind color palettes (`bg-zinc-*`, `text-slate-*`), arbitrary brackets (`bg-[#...]`), bare opaque `bg-white`/`text-black`, or manual `dark:*` color overrides (e.g., `dark:bg-card`).
4. To invert a surface or switch themes locally, apply `data-color-mode="invert"` or a registered mode from the Manifest (`data-color-mode="sepia" | "dark" | "dim"`). Never duplicate styles with `dark:*` modifiers.
5. Respect scope boundaries strictly: never use `Scope "landing" ONLY` tokens (`hero-glow`) inside App UI (`src/app/(app)/**`, `src/components/app/**`) or `Scope "app" ONLY` tokens (`rail-bg`) inside Marketing pages.
6. After editing UI files, run `npm run verify:design:fast` and fix every reported violation before finishing.
```

### 5.2 Ring 2 — Deferred `.d.ts` Augmentation (Dropped for v1)

**v1 drops generated `.d.ts` augmentation** (`color.generated.d.ts` is not emitted as a v1 artifact). TypeScript safety in v1 comes from strict config types in `packages/core` and `motion.generated.ts`, with `.d.ts` attribute augmentation deferred post-v1 if needed; Ring 1 Skills (`~/.agents/skills/color/SKILL.md`) and Ring 3 (`~/scripts/check-design-contract.mjs`) remain active.

### 5.3 Ring 3 — Sub-Second Mechanical Enforcement (`~/scripts/check-design-contract.mjs`)

Executes inside the **single identical universal zero-dependency tokenizer script** (`~/scripts/check-design-contract.mjs`) shared across every `/ds/*` registry item (`https://r.satisium.com/ds/{guard,system,color,type,motion,surface,preset-neutral,preset-editorial}.json`, so adding Typography or Motion later never overwrites Color rules):

- **Dynamic Activation & Contract Version Guard:** Discovers `color.contract.json` automatically in both `styles/color/` and `src/styles/color/` and parses it via `JSON.parse()` (`<2ms`), requiring `"contractVersion": 1` (exiting `2` with `npx shadcn@latest add @satisium/guard` if an older checker encounters a higher `contractVersion`). When installed standalone on an existing `shadcn` repo via `https://r.satisium.com/ds/guard.json` (`@satisium/guard`, no `color.contract.json`), it automatically activates default `shadcn` auto-detect rules against existing CSS.
- **Two Execution Speeds:**
    - `npm run verify:design:fast` — Runs `node scripts/check-design-contract.mjs` in **less than 300ms** (ideal for automated post-edit AI harness hooks such as `.claude/settings.json`).
    - `npm run verify:design` — Runs `tsc --noEmit && node scripts/check-design-contract.mjs` for CI and pre-commit verification.
- **Brownfield & Prototyping Flags:** `-changed` / `-staged` (git-diff ratchet) and `-warn` (non-blocking prototyping).
- **Color Contract Rules Enforced:**
    - **Core Rules (Always Active):** Bans raw `#hex`, `rgb()`, `rgba()`, `hsl()`, `hsla()`, and `oklch()` literals in CSS and TSX/Vue/Svelte/Astro style objects outside config/generated/SVG/ignored paths; verifies host `@layer` ordering (`color.safety` above `components`).
    - **Opt-In Tailwind Rules (`tailwindV4Enabled: true`):** Bans default Tailwind palettes (`bg-zinc-*`, `text-gray-*`, `border-slate-*`, `bg-blue-*`, etc.), arbitrary color brackets (`bg-[#...]`, `text-[oklch(...)]`), bare opaque `bg-white` / `bg-black` / `text-white` / `text-black` (permitting translucent scrims like `bg-black/50` only when `allowBlackWhiteScrims: true`), and manual `dark:*` color overrides (`dark:bg-*`, `dark:text-*`, `dark:border-*`).
    - **Cross-Scope `paths` Guard:** Reads `scopes.<name>.paths` and `exclusiveTokens` from `color.contract.json` and fails immediately with a **Cross-Scope Token Violation** if an exclusive token (`bg-hero-glow`, `var(--hero-glow)`) appears inside a foreign scope path (`src/components/app/**`).
- **Auditable Escape Hatch:**TypeScript
    
    # 
    
    ```
    // color-engine-ignore: third-party payment brand mark requires exact trademark hex
    <svg fill="#635BFF" />
    ```
    

## 6. Locked v1.6 Production Invariants

| **Dimension** | **v1.6 Production Guarantee** |
| --- | --- |
| **Unbranded Purity & Dual Delivery** | Universal public standard; 100% unbranded consumer files and zero runtime npm dependencies. Supports both **Static-Only Consumer Mode** (compiled files only from `https://r.satisium.com/ds/{name}.json` with Split-Target `styles/*`, `~/scripts/*`, `~/.agents/skills/*`, zero `~/src/`, zero `~/AGENTS.md`) and **Local Authoring Mode** (`npx satisium build` via pure-JS `jiti`). `color.generated.css` is 100% pure W3C CSS (`@layer color.base, color.safety;`). |
| **Host Loader / Pure Compiler Split** | Host Loader resolves `preset` + `extends` chains (pure-JS `jiti` via `npx satisium build` or Studio fetch) into plain objects; `compileColor(resolvedChain)` is 100% synchronous, zero-`fs`, and browser-isomorphic, producing byte-for-byte identical outputs across CLI and Studio runs. |
| **Generalized `1..N` Modes & `next-themes`** | Supports **1 mode** (zero unused CSS), **2 modes** (`light` + `dark`), or **N runtime themes** (`sepia`, `dim`, `midnight`, etc.) via `modes` registry (`scheme`, `default`, `extendsMode`, `invertTo`, `prefersColorScheme`)—working natively with `next-themes` (`class` or `data-theme`). |
| **Pluggable `standard` & `adapters`** | Built-in `standard` contracts (`"shadcn"`, `"minimal"`, `"none"`) live in compiler core (`standards/*`), plus inline custom org contracts; pure `ColorAdapter` emitters (`adapters/*`) keep Tailwind v4 opt-in and open to W3C DTCG, Material 3, Radix, Mantine, and native targets. |
| **Three Authoring Gears & Audits** | Build-time OKLCH seed helpers, cycle-checked `var(--*)` semantic aliases, unconditional manual overrides, and non-blocking compile-time WCAG 2.2, APCA ($L^c$), and sRGB/Display P3 gamut diagnostics. |
| **Safe Selector Default & Polarity Parity** | Defaults to universally compatible `scopeMode: "selectors"` (emitting root `.M, [data-theme="M"]` selectors before `[data-color-mode="M"]` subtree overrides across Tiers 3–5 and `@layer color.safety` so single-level subtree overrides win by source order; opt-in `scopeMode: "scope"` for arbitrary N-level nested subtree proximity), emitting `color-scheme: light \| dark` on every block, Dead-Variable Elimination, Complete Scope Emission, sibling `initial` resets, forced-mode parent → scoped child parity, scoped descendant inversion, and local double-inversion. |
| **Per-Cell Static High-Contrast Safety** | `@layer color.safety` computes hue-preserving static `oklch(...)` literals per `(Scope, Mode)` cell (`>= 7.0:1` muted ink, `>= 3.0:1` borders, deduplicated within each selector tier, zero `var(--*)` cycles, zero `!important`) plus `forced-colors: active` guards; `color-scheme` syncs automatically with `surface.css` v1.3 `light-dark()` elevation shadows across all `1..N` modes. |
| **Sidecar-Backed `<300ms` Governance** | At-most-20-line Manifest Header + thin `SKILL.md` + strict config types in `packages/core` (v1 drops `*.generated.d.ts`) + `color.contract.json` (`contractVersion: 1`, `specVersion: "1.6"`) + identical universal `~/scripts/check-design-contract.mjs` (`verify:design:fast` in `<300ms`, dual-path discovery, standalone `/ds/guard.json` `shadcn` auto-detect, `--changed`/`--warn`, cross-scope `paths` checks, auditable escape hatch). |

