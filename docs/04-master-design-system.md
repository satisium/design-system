# Master Design System: Cross-Socket Architecture Specification

**Document Type:** Master System Architecture, Cross-Socket Contract, UX/DX, Governance & Preset Conformance Specification

**Version:** 2.0 (Production Standard — Unifying **Color v1.6**, **UI Typography v1.9 + Typeset v1.0**, **Motion v1.7**, **Surface Compiler v2.0** (with v1.3 fallback), Native Spacing/Layout, 3 Canonical Scopes (`app | docs | landing`), Host Loader / Pure Compiler Split, `*.contract.json` (`contractVersion: 1`) Sidecar Governance, Standalone `/ds/guard.json` Anti-Drift Wedge, **6 AI Skills**, & 100% Unbranded Consumer Contract)

**Target Audience:** Design Engineers, Frontend Architects, Design Systems Leads, Platform Engineers, AI Coding Agents

**Runtime Footprint:** 0 KB JavaScript Default (100% Pure W3C CSS Core) + ~1 KB Opt-In Pure-Data TypeScript Physics Module (`motion.generated.ts`, Zero Imports)

**Distribution Model:** Strict Copy-Owned, 100% Unbranded Source Files via Open Static JSON Registry (`shadcn` `registry-item.json` Schema — Zero Runtime `node_modules` Dependencies)

> [!NOTE]
> **v2.0 Architecture Summary:**
> - **4 Compiled Sockets + Optional Typeset:** `color` (`color.generated.css`, `color.contract.json`, `color.tailwind.css`), `type` (`type.generated.css`, `type.preload.json`, `type.contract.json`, `type.tailwind.css` + optional quarantined `styles/typeset.css` in `@layer type.base`), `motion` (`motion.generated.css`, `motion.generated.ts`, `motion.contract.json`, `motion.tailwind.css`), and `surface` v2.0 (`surface.generated.css`, `surface.contract.json`, `surface.tailwind.css`). Legacy flat `surface.css` v1.3 remains supported when a minimal `{ radius }` config is supplied.
> - **3 Canonical Scopes:** `app`, `docs`, and `landing` (`data-color-scope`, `data-type-scope`, `data-motion-scope`).
> - **6 AI Skills:** `design-contract`, `color`, `typography`, `motion`, `surface`, and `ui-port`.
> - **Surface Spec:** See [docs/07-surface-spec.md](./07-surface-spec.md) for full Surface v2.0 configuration, elevation modes, border policy, glass/layers/roles, and checker rules.

---

## 1. Executive Thesis, Core Philosophy & Explicit Non-Goals

### 1.1 The Core Problem

Frontend design systems routinely break down at the intersection of **Day-0 speed**, **Day-2+ craft evolution**, and **AI-assisted development**:

* **Flat CSS variable sheets drift silently:** Hand-maintained `:root` and `.dark` files provide no binary font-metric calibration, no CSS-to-JS physics parity, no multi-theme (`1..N`) or nested scope boundaries, no native `color-scheme` enforcement, and no mechanical post-edit verification. Across pull requests—especially with AI coding agents—codebases accumulate raw `#hex`/`oklch()` literals, unregistered palette classes (`bg-zinc-900`), ad-hoc font sizes (`text-[15px]`), `transition-all` layout thrash, broken nested inversions, and corrupted Markdown prose.
* **JSX-coupled scaffolders fracture on redesign:** Theme generators that encode visual identity by rewriting component markup make Year-2 visual updates destructive, colliding with custom product edits.
* **Monolithic npm token libraries lock teams in:** Distributing design tokens and stylesheets inside versioned `node_modules` packages couples repositories to framework-specific upgrade cycles, hides the live contract from engineers and AI agents, and introduces vendor lock-in inside application source trees.

This standard solves all three problems by compiling visual and kinetic craft into **decoupled, copy-owned, 100% unbranded W3C web-platform contracts** verified mechanically in less than 300 milliseconds.

### 1.2 Core Philosophy: Directing the Compiler

At its core, this architecture turns design system authoring into **directing a deterministic compiler to generate the exact variables, rules, types, and metadata you declare**—rather than hand-maintaining brittle stylesheets or locking into someone else's fixed token list.

1. **Phase 1 — Authoring Time (Unrestricted Craft):** Design engineers express intent in declarative TypeScript configurations (`design-system/*.config.ts`) or optional browser authoring studios—choosing arbitrary kebab-case token names, **1, 2, or N runtime themes/modes** (`light`, `dark`, `sepia`, `dim`, `midnight`, etc.), custom `oklch()` palettes, self-hosted `.woff2` binaries or `next/font/google` / plain HTML Google Fonts, spring differential parameters (`stiffness`, `damping`, `mass`), pluggable ecosystem validation contracts (`standard`) and output emitters (`adapters`), fractal inheritance chains (`Global → Group → Sub-Group → App`), and multi-surface scopes (`app` vs. `landing`).
2. **Phase 2 — Consumption Time (Sealed Determinism):** Pure, stateless, browser-isomorphic TypeScript compilers execute all perceptual math, SFNT font-table calibration, closed-form analytical ODE spring integration, and `Scope × Mode` matrix resolution once at compile time—freezing them into static W3C CSS, pure-data TypeScript physics exports (`motion.generated.ts`; v1 drops `*.generated.d.ts`), machine-readable `*.contract.json` (`"contractVersion": 1`) sidecars, top-of-file Manifest Headers, thin AI skill rules, and a single universal sub-300ms tokenizer checker. Once compiled, developers and AI agents consume exclusively the sealed contract with **0 KB** of runtime compiler code shipped to end users.

### 1.3 Universal Public Standard, Product vs. Org Boundary & Detached Consumer Contract

* **Universal Public Standard:** This specification defines an unopinionated public standard—schemas, pure-TypeScript compilers, compiled W3C CSS/TS contracts, static registry serialization, and a zero-dependency verification harness—built so *any* developer, team, or organization can adopt and ship it on any web stack.
* **Product vs. Org Boundary:** `satisium/design-system` is an independent public and commercial product repository (just like `satisium/ui` and `satisium/ease`), **not** an internal Satisium org repository storing Satisium's brand tokens. Every consumer—including Satisium Org itself (`Org Base → Group Extensions → Repo Extensions`), the Specialist Studios (`color`, `type`, `motion`), and `satisium/design-system`'s own flagship web UI (`apps/web`)—consumes **detached, self-contained output files** (`*.generated.*`, `surface.css`, `*.contract.json`, `SKILL.md`, `~/scripts/check-design-contract.mjs`) with zero runtime or source tie back to the `satisium/design-system` repo.
* **100% Unbranded Consumer Codebase:** Every file written into a consumer repository is completely brand-neutral (`design-system/*.config.ts`, `styles/*`, `~/scripts/check-design-contract.mjs`, `~/.agents/skills/{design-contract,color,typography,motion,ui-port}/SKILL.md`, `preset: "neutral"` / `"editorial"`, neutral Manifest headers). External branding (such as `@satisium` / `https://r.satisium.com/ds/{name}.json`) appears strictly as an optional registry or one-shot CLI origin—never as lock-in inside the consumer's source tree or `package.json`, and the registry never ships `~/AGENTS.md` or hardcodes `~/src/`.
* **Consumer #1 Boundary:** Organizations—including Satisium acting as Consumer #1—supply their own brand grammar, internal token floors, and stricter scrim policies strictly as authoring configurations and presets compiled into detached consumer files, never hardcoded into the universal compilers.

### 1.4 Foundational Architectural Invariants

* **Pure Web Platform CSS Core:** Core `*.generated.css` files and `surface.css` emit strictly W3C standard CSS (`@layer`, `@font-face`, custom properties, `oklch()`, `color-scheme`, `light-dark()`, `linear()`, `clamp()`, `text-box-trim`). They contain zero Tailwind directives (`@theme inline`, `@utility`) and zero host-framework layer names—dropping natively into plain HTML, CSS Modules, Astro, Svelte, Vue, React, and Web Components.
* **Safe Universal Compatibility Default:** Features that degrade gracefully (`linear()`, Baseline Widely Available; `light-dark()`, Baseline Widely Available with `@supports not` fallback; `text-box-trim`, Baseline 2026 Newly Available) emit progressively. Features that fail non-gracefully when unsupported (`@scope`) default to universally compatible standard selectors (`scopeMode: "selectors"`), keeping `@scope` as an explicit opt-in (`scopeMode: "scope"`) for modern-only targets.
* **Host Loader / Pure Compiler Split:** All filesystem reads (`extends`, `.woff2` buffers), pure-JS `jiti` TypeScript loading (invoked via `npx satisium build` / `packages/cli` + `packages/core` Host Loader across Node `22+` CJS and ESM repos), network fetches, and Brotli decompression live strictly in the **Host Loader** (CLI or browser Studio). Core compilers (`compileColor`, `compileType`, `compileMotion`) accept strictly plain objects (plus optional font buffers/decompressor)—guaranteeing 100% browser isomorphism and byte-for-byte determinism.
* **Dual Zero-Runtime-Dependency Consumption Modes:**
1. *Static-Only / Registry Consumer Mode:* Installs compiled outputs (`*.generated.*`, `*.contract.json`, `surface.css`, `SKILL.md`, `~/scripts/check-design-contract.mjs`) with zero local compiler, zero config files, and zero npm dependencies.
2. *Local Authoring Mode:* Adds `design-system/*.config.ts` (typed optionally via `@satisium/design-core` in `devDependencies` or plain `satisfies` / JSDoc) compiled via one-shot `npx satisium build` / `dev` (pure-JS `jiti`). Production `package.json` holds **zero** runtime design-system dependencies in either mode.


* **Opt-In Host Adapters With Clean Cascade Layering:** Tailwind v4 integrations compile into separate `*.tailwind.css` adapter files with cycle-free variable mappings; `motion.generated.css` always emits self-contained `.motion-*` rules in `@layer motion.base` for non-Tailwind consumers, cleanly overridden by `@utility motion-*` in `@layer utilities` when `motion.tailwind.css` is imported. The host application owns its master `@layer` declaration on line 1 of `globals.css`.
* **Contract Determinism, Not Layout Rigidity:** The system governs color polarity, UI typography, motion physics, and surface elevation mechanically while keeping layout grids, component composition, and product architecture completely creative.

### 1.5 Explicit Non-Goals

* Building compiler engines, AST pipelines, or `.d.ts` generators for **Spacing / Layout** or **Surface / Elevation**.
* Styling long-form Markdown/MDX editorial prose inside the UI Typography Engine (handled strictly by a dedicated prose stylesheet such as `.typeset`).
* Emitting host-framework directives (`@theme`, `@utility`) or host layer names (`theme`, `components`, `utilities`) inside core `*.generated.css` or `surface.css` files.
* Computing runtime semantic tokens via dynamic CSS `color-mix()`, `oklch(from ...)`, runtime `calc()` on spring settle durations, or JavaScript ResizeObservers (`color-mix(in oklch, ...)` is allowed strictly inside Surface v2.0 `progressive-blur-*` edge-fade masks).
* Encoding DOM-coupled component choreography (marquees, scroll-linked parallax scenes, WebGL shaders, animated charts) inside core token compilers.
* Inlining binary `.woff2` font files inside static `registry-item.json` payloads.

---

## 2. System Topology: The 3+1+1 Layer Stack

A compiler socket earns its engineering footprint **only** when authoring intent must be mathematically transformed into distinct runtime artifacts (gamut/mode/contrast resolution, font binary table calibration, closed-form analytical spring ODE integration). Applying that boundary strictly yields the **3+1+1 stack**:

| Layer | Type | Repository Location | Engineering Rationale |
| --- | --- | --- | --- |
| **1. Color (v1.6)** | Compiled Socket | `design-system/color.config.ts` → `styles/color/*` | Resolves `1..N` runtime modes across `Scope × Mode` matrices, emits native `color-scheme`, separates pluggable `standard` validators from `adapter` emitters, audits WCAG/APCA & P3 gamuts, computes per-cell hue-preserving static high-contrast literals, and emits `color.contract.json` (`contractVersion: 1`, `specVersion: "1.6"`). |
| **2. UI Typography (v1.9)** | Compiled Socket | `design-system/type.config.ts` → `styles/type/*` | Parses `.woff2` SFNT tables into single-baseline CLS fallback metrics (or bridges `next/font`/Google Fonts via `hostVar` / external stacks), computes zoom-safe `svi`/`cqi` clamps, quarantines `.typeset` Markdown prose, enforces 16-property atomic role resets, and emits `type.contract.json` (`contractVersion: 1`, `specVersion: "1.9"`). |
| **3. Motion (v1.6)** | Compiled Socket | `design-system/motion.config.ts` → `styles/motion/*` | Solves closed-form spring ODEs (locked settle, perceptual, RDP & Bézier constants) into synchronized CSS `linear()` + settled durations + pre-computed perceptual exits + exact `motion` JS spring tuples, emits self-contained `.motion-*` rules in `@layer motion.base`, composes `.motion-press` cleanly, swaps `120ms` reduced-motion tokens safely, and emits `motion.contract.json` (`contractVersion: 1`, `specVersion: "1.6"`). |
| **4. Surface & Shape (v1.3)** | Thin Static Template (`compileSurface`) | `styles/surface.css` *(optional `design-system/surface.config.ts` `--radius` anchor only; zero AST/token compiler)* | Holds a single `--radius` anchor (`calc()` steps) and 4 elevation shadow levels inside `@layer surface`, automatically tracking all `1..N` light/dark/custom modes and arbitrary-depth inversions via `light-dark()` + `color-scheme` (with a `@supports not` 4-pass legacy fallback). |
| **5. Spacing & Layout** | Native Web Platform | Native CSS Grid / Flexbox + `0.25rem` (`4px`) grid | Preserves developer and LLM spatial intuition (`p-4`, `gap-6`); governed strictly by banning arbitrary pixel brackets (`p-[13px]`, `gap-[7px]`). |

---

## 3. Complete Technical Specification of All Five Layers

### 3.1 Socket 1 — Color Engine (v1.6)

* **Pure W3C Cascade Layers:** `@layer color.base, color.safety;`
* **Generalized `1..N` Runtime Modes & Native `next-themes` Interop:**
* Modes are registered explicitly in `modes: Record<ModeName, ModeDefinition>`, where each mode declares `scheme: "light" | "dark"`, `default?: boolean` (exactly one), optional `extendsMode?: ModeName` (cycle-checked compile-time inheritance so authors only override tokens that differ in `sepia` or `dim`), optional `invertTo?: ModeName` (enabling local subtree polarity flips via `data-color-mode="invert"`), and optional `prefersColorScheme?: "light" | "dark"`.
* **1 Mode (Single-Theme):** Compiles only `:root` + `[data-color-scope]` blocks with `color-scheme`; emits zero unused mode selectors and narrows strict mode types in `packages/core` without `"invert"`.
* **2 Modes (`light` + `dark`):** Lean two-mode stylesheet supporting `.light`, `.dark`, `[data-theme]`, `[data-color-mode]`, `invert`, and `modeStrategy: "class" | "media" | "auto"`.
* **3+ Modes (`light`, `sepia`, `dim`, `dark`, `midnight`, etc.):** Emits root `:is(.{mode}, [data-theme="{mode}"])` selectors **before** subtree `[data-color-mode="{mode}"]` override selectors across every scope—working natively out of the box with `next-themes` (`attribute="class"` or `attribute="data-theme"` with `themes={[...]}`) and single-level subtree mode overrides by CSS source order (multi-level nested subtree proximity requires opt-in `scopeMode: "scope"`).


* **Pluggable `standard` Contracts, Output `adapters` & Additive Packs:**
* Built-in `standard` validation contracts live inside compiler core (`packages/core/src/color/standards/`): `"shadcn"` *(default starter)*, `"minimal"`, or `"none"`; organizations can also pass inline custom `{ name, requiredTokens, contrastPairs }` objects in their config.
* Pure `ColorAdapter` output emitters (`tailwindV4` built-in; extensible to W3C DTCG JSON, Material 3, Radix, Mantine, SwiftUI/Compose) consume `ResolvedColorIR` with zero changes to core resolution math.
* Opt-in additive packs (`status`, `charts`, `sidebar`, `scrim`) emit **zero bytes** unless enabled.


* **Three Gears of Authoring Authority + Perceptual Audits:** Build-time OKLCH seed helpers (`deriveNeutralScale`, `deriveActionStates`), cycle-checked `var(--*)` semantic aliases, and unconditional manual `oklch()` overrides—audited by non-blocking compile-time **WCAG 2.2**, **APCA ($L^c$)**, and **sRGB / Display P3 gamut** diagnostics across every `(Scope, Mode)` cell.
* **Safe Selector Default (`scopeMode: "selectors"`), Opt-In `@scope` & Full `Scope × Mode × Invert` Parity:**
* Uses a verified 5-tier selector specificity ladder by default (universally supported; emitting root `.M, [data-theme="M"]` before `[data-color-mode="M"]` across Tiers 3–5 and `@layer color.safety` so single-level subtree overrides win by source order, while opt-in `scopeMode: "scope"` unlocks native donut `@scope` for arbitrary N-level nested subtree proximity).
* Emits explicit `color-scheme: light;` or `color-scheme: dark;` on **every** resolved `(Scope, Mode)` and inversion block—syncing native scrollbars, form pickers, and `surface.css` v1.3 elevation shadows automatically.
* Preserves parent polarity on forced-mode parent → scoped child, preserves scope and exclusive tokens (`--hero-glow`) on descendant inversions, resolves local double-inversions via zero-specificity `:where(:root:not(...))` default-root guards, protects re-scoped children with `:not([data-color-scope])`, applies Dead-Variable Elimination on `:root`, enforces Complete Scope Emission per `(Scope, Mode)` block, and emits explicit sibling `initial` resets for exclusive tokens.


* **Per-Cell Deterministic High-Contrast Safety & Configurable Tailwind Lockdown:** `@layer color.safety` computes hue-preserving static `oklch(...)` literals **per `(Scope, Mode)` cell** via binary lightness search (`>= 7.0:1` WCAG AAA for `muted-foreground`, `>= 3.0:1` for `border`/`input`), deduplicating identical output cells with zero `var(--*)` cycles and zero `!important`, alongside `forced-colors: active` guards. Optional `color.tailwind.css` maps all tokens inside `@theme inline`; when `lockPalette: true`, it strips default Tailwind palettes (`--color-*: initial;`) while preserving `--color-transparent` and `--color-current`—and optionally preserving `--color-black` / `--color-white` when `allowBlackWhiteScrims: true` (set `false` when enforcing strict semantic `scrim` tokens).

### 3.2 Socket 2 — UI Typography Engine (v1.9)

* **Pure W3C Cascade Layers:** `@layer type.base, type.role, type.safety;`

#### Why UI Typography and Markdown Prose Stay Strictly Separate

Application UI and long-form Markdown prose share fonts and colors, but obey **opposite typographic physics**:

* **UI Typography (`type.generated.css`)** requires zero built-in element margins (`margin-block: 0` so Flexbox/Grid `gap` owns spacing), optical cap-height trimming (`text-box-trim`) for box centering, scan-optimized tight leading (`1.0`–`1.45`), and unstyled `<ul>`/`<ol>`/`<li>` elements (which represent navigation bars, tabs, dropdown menus, and command lists in apps—not prose bullet lists).
* **Markdown / Editorial Prose (e.g., `.typeset`)** requires asymmetric vertical flow margins, reading-optimized leading (`1.6`–`1.8`) and measure (`60ch`–`72ch`), untrimmed line boxes, and full styling for `ul`, `ol`, `li`, `pre`, `blockquote`, `hr`, `table`, and `figure`.

**The Four-Part Handoff Contract:**

1. **Lean Tier 1 UI Tag Floor:** Mandatory UI styling covers **strictly UI-native tags**—`h1`–`h6`, `p`, `small`, `code`, and form controls (`input`, `select`, `textarea`). Editorial tags (`ul`, `ol`, `li`, `pre`, `blockquote`, `table`) are excluded from the UI floor so `.typeset` holds exclusive ownership of document structure.
2. **Quarantine Across Both `type.base` and `type.safety`:** `quarantine: [".typeset"]` disables UI tag rules **and** UI language leading floors inside `.typeset` and `[data-type-ignore]`, so localized Markdown articles (`<article class="typeset" lang="ja">`) preserve their own `1.75`–`1.8` prose leading untouched.
3. **Shared Foundation Plumbing:** `:root` publishes `--type-font-sans`, `--type-font-mono`, and any custom slots so `.typeset` consumes calibrated fonts and Color's semantic variables with zero duplicate `@font-face` declarations.
4. **Real-Specificity Widget Restoration (`[data-type-resume]`):** Interactive UI components embedded *inside* a `.typeset` Markdown document restore UI typography via `[data-type-resume] tag` at real `(0,1,1)` specificity (never wrapped in `:where()`), beating earlier `.typeset` rules layered before `type.generated.css`.

#### Core Typography Mechanisms

* **Unlimited Font Slots & Three Clean Provisioning Modes:**
1. *Mode A — Self-Hosted `.woff2` Binaries (`files`):* Parsed at compile time via an injectable Brotli decompressor (Node `zlib` in CLI, WASM in browser Studios) reading SFNT binary tables (`head`, `hhea`, `OS/2`) to emit **one exact single-baseline fallback `@font-face` per face** (`Arial` for sans, `Times New Roman` for serif, `Courier New` for mono—matching `next/font` calibration precision) plus `type.preload.json` descriptors for `preload: true` faces.
2. *Mode B — Framework Variable Bridge (`hostVar` — Recommended for `next/font/google` & Astro Fonts):* Binds `--type-font-<slot>` directly to `var(--font-...)` exposed on `<html>` with zero duplicate `@font-face` rules and zero duplicate preloads.
3. *Mode C — External Stylesheet Stack (`external: true` — Plain HTML Google Fonts `<link>`):* References loaded Google Fonts family names cleanly inside the slot stack without emitting guessed `.woff2` URLs.


* **Standardized 7-Role Compact App Micro-Scale + 16-Property Atomic Reset:** Ships 7 standard UI micro-roles (`title-sm`, `body-sm`, `body-xs`, `mono-sm`, `label`, `caption`, `eyebrow`) alongside unlimited custom and scope-exclusive roles (`kpi`, `heroDisplay`). Every `[data-type-role]` resets all **16 typographic and vertical margin properties** (plus internal unitless `--_type-leading`) so accessible HTML outlines (`<h2 data-type-role="eyebrow">`) never bleed heading styles.
* **Zoom-Safe Fluidity & Optical Cap-Height Trim:** Compiles fluid scales to `clamp(minRem, calc(interceptRem + slope * 1svi), maxRem)` (or opt-in `1cqi` paired with `[data-type-container]`), flagging WCAG 1.4.4 zoom violations whenever `max / min > 2.5` or `interceptRem <= 0`. Progressive `text-box-trim: trim-both; text-box-edge: cap alphabetic;` aligns headings, labels, and badges optically.
* **Safe Quarantine Default & Generalized N-Scope Role Isolation:** Defaults to universally compatible `scopeMode: "selectors"` with generalized N-scope 16-property `revert-layer` neutralization across arbitrary scope counts; opt-in `scopeMode: "scope"` uses native resumable donut `@scope` boundaries.
* **Quarantined Mobile, Script, UGC & Multi-Line Truncation Safety (`@layer type.safety`):**
* Coarse-pointer form controls (including controls inside `[data-type-resume]`) enforce `font-size: max(1rem, var(--type-input-size))` to eliminate iOS Safari input auto-zoom.
* Native `:lang(ar, fa, he, hi, bn, ta, te, kn, ml, th, ja, zh, ko)` (respecting inner `lang="en"` overrides), `[data-type-ugc]` (and descendants), plus `:where(.truncate, [class*="line-clamp-"], [data-type-truncate])` disable `text-box-trim` so diacritics and single-line or multi-line clamped descenders (`g`, `j`, `p`, `y`) never clip.
* Unitless `line-height: max(var(--_type-leading, 1.5), var(--type-leading-min))` applies **strictly** to quarantined UI text tags (`h1`–`h6`, `p`, `small`, `code`), `[data-type-resume]` UI text tags, and `[data-type-role]`—never `*` and never `.typeset` prose.


* **Opt-In Tailwind v4 Adapter (`type.tailwind.css`):** Maps every configured font slot inside `@theme inline` (`--font-sans`, `--font-mono`, `--font-display`, etc.).

### 3.3 Socket 3 — Motion Engine (v1.6)

* **Pure W3C Cascade Layers:** `@layer motion.base, motion.safety;`
* **Sparse Posture + Clear CSS-First vs. `motion` Boundary:**
* Silence is the default; ~90% of DOM elements never animate.
* **Default CSS Path (~80% of functional UI, 0 KB JS):** Hover states, focus transitions, tactile presses, Radix/Base UI/Popover open-close animations, and SSR hero entrances execute purely in W3C CSS (`motion.generated.css` + optional `motion.tailwind.css`).
* **Standard JS Physics Runtime (`motion`: `motion/react` / `motion-v`):** Activated strictly for capabilities static CSS cannot perform accurately—**mid-motion gesture interruption with velocity carry-over**, **drag/flick release velocity**, **shared-element FLIP layout transitions (`layoutId`)**, and **coordinated React unmount choreography (`<AnimatePresence>`)**. Consumes zero-import pure-data `motion.generated.ts` (~1 KB) paired with `<MotionConfig reducedMotion="user">` at the app root. Opt-in `waapi: true` emits Web Animations API descriptors for vanilla/non-`motion` stacks.


* **Unified Closed-Form Analytical ODE Spring Solver (Locked Constants):**
* Solves every spring's damped harmonic oscillator equation ($m\ddot{x} + c\dot{x} + k(x - 1) = 0$, authored in physics `stiffness`/`damping`/`mass` or perceptual `visualDuration`/`bounce` coordinates) analytically in closed form across underdamped, critically damped, and overdamped regimes using locked constants:
* **Settling threshold ($T_{\text{settle}}$):** $|x(t) - 1| \le 0.001$ and $|\dot{x}(t)| \le 0.001$.
* **Perceptual duration ($T_{\text{perceptual}}$):** First timestamp where $|x(t) - 1| \le 0.05$ (`95%` completion envelope).
* **RDP `linear(...)` decimation:** Tolerance $\varepsilon = 0.002$, capped at `32` points (strictly monotonic $y \in [0, 1]$ whenever $\zeta \ge 1$).
* **`cubic-bezier()` fallback:** Deterministic least-squares fit over $[0, T_{\text{perceptual}}]$ (clamped to $y \in [0, 1]$ whenever $\zeta \ge 1$).


* Emits four synchronized artifacts: exact JS tuple, CSS `linear(...)` + $T_{\text{settle}}$ inside `@supports`, `cubic-bezier()` + $T_{\text{perceptual}}$ fallback, and **pre-computed perceptual exit timings** ($\text{round}(T_{\text{perceptual}} \times \text{exitRatio})$) mirrored 1:1 between CSS (`--motion-surface-exit`, `--motion-overlay-enter/exit`, `--motion-drawer-exit`) and `TRANSITIONS_BY_SCOPE` in `motion.generated.ts`—eliminating runtime CSS `calc()` drift on $T_{\text{settle}}$.


* **Tier 1 Mandatory 6-Intent Floor + Open Scoped Intents:** Enforces 6 role-named intents (`instant`, `micro`, `surface`, `overlay`, `drawer`, `layout`), 3 springs (`snappy`, `smooth`, `drawer`), 2 curves (`out`, `inOut`), sub-300ms perceptual ceiling, `0.95`–`0.98` scale floor, deterministic faster exits (`exitRatio: 0.72`), and capped `staggerDelay`. Scope-exclusive marketing intents include CSS-only SSR-safe `[data-motion-hero]` keyframes (with nested foreign-scope reset) and viewport-safe `motionLandingPresets.reveal` (`viewport: { once: true, amount: "some" }`).
* **Composable `.motion-press` & Self-Contained Base Utilities:** `:where(.motion-press)` in `@layer motion.base` supplies a zero-specificity fallback transition for standalone press usage, while `.motion-press` / `@utility motion-press` declares only the disabled-guarded active scale rule (`:active:not(:disabled, [aria-disabled="true"], [data-disabled])`). Stacking `motion-micro motion-press` or `motion-spring-snappy motion-press` composes cleanly with zero clobbering. `motion.generated.css` always emits `.motion-instant`, `.motion-micro`, `.motion-press`, and `.motion-spring-*` inside `@layer motion.base` regardless of `adapters.tailwindV4` so static `/ds/*.json` packs work out of the box for non-Tailwind consumers; when `motion.tailwind.css` is imported, `@utility motion-*` in `@layer utilities` overrides `@layer motion.base` cleanly by CSS cascade layer order.
* **Safe JS Preset Style Merging & Zero-Bloat Adapters:** Directional factories `motionPresets.surface(side, { style })` and `drawer(side, { style })` preserve computed `transformOrigin` when merging inline styles. Opt-in `adapters.overlays` (`radix`, `base-ui`, `react-aria`, `popover`), `viewTransitions`, and `waapi` emit zero bytes when disabled.
* **Event-Safe Vestibular Safety (`@layer motion.safety`):** `@media (prefers-reduced-motion: reduce)` collapses travel distances to `0px`, scale offsets to `1`, and every single enter and exit timing token directly to `120ms` (`--motion-reduced-duration`, zero `!important`, zero `0ms` or `86.4ms` anomalies), preserving `transitionend` and headless `animationend` unmount callbacks and matching `<MotionConfig reducedMotion="user">` 1:1.

### 3.4 Layered Static Surface Contract (`styles/surface.css` v1.3 — Thin `compileSurface` Template)

Shape and elevation live in one static, copy-owned CSS file separate from `globals.css` so presets swap corner geometry and elevation feel cleanly via registry updates with zero merge conflicts. `compileSurface` / `design-system/surface.config.ts` is strictly a **thin static template generator** (`--radius` anchor only—zero AST or token compiler). Version 1.3 wraps all rules inside `@layer surface`, uses cycle-free `--surface-radius-*` / `--surface-shadow-*` tokens, and pairs Baseline Widely Available `light-dark()` with a `@supports not` 4-pass fallback—automatically tracking **all `1..N` runtime modes (`light`, `sepia`, `dim`, `dark`, `midnight`) and arbitrary-depth inversions** directly from Color v1.6's inherited `color-scheme` with zero hardcoded theme names:

```css
/* ============================================================================
 * SURFACE CONTRACT v1.3 (Static Shape & 1..N Mode-Aware Elevation — No Compiler)
 * Layer:  @layer surface (Pure W3C CSS — zero host coupling)
 * Anchor: --radius (shadcn-compatible single radius anchor)
 * Tokens: --surface-radius-sm/md/lg/xl, --surface-shadow-xs/sm/md/lg
 * Sync:   Automatically follows Color v1.6 `color-scheme` across all 1..N modes
 *         and arbitrary-depth inversions via light-dark() (+ legacy fallback).
 * ============================================================================ */

@layer surface;

@layer surface {
  /* 1. Single Radius Anchor & Derived Geometry Steps */
  :root {
    --radius: 0.5rem;
    --surface-radius-sm: calc(var(--radius) - 4px);
    --surface-radius-md: calc(var(--radius) - 2px);
    --surface-radius-lg: var(--radius);
    --surface-radius-xl: calc(var(--radius) + 4px);
  }

  /* 2. Modern Baseline (Chrome 123+, Safari 17.5+, Firefox 120+):
   *    Evaluates dynamically against each element's inherited `color-scheme`,
   *    giving every light-scheme mode (light, sepia) crisp drop shadows and
   *    every dark-scheme mode (dark, dim, midnight) deeper depth + 1px specular rim. */
  @supports (color: light-dark(black, white)) {
    :root {
      --surface-shadow-xs:
        0 1px 2px light-dark(oklch(0 0 0 / 0.05), oklch(0 0 0 / 0.35)),
        inset 0 1px 0 light-dark(transparent, oklch(1 0 0 / 0.06));
      --surface-shadow-sm:
        0 2px 5px light-dark(oklch(0 0 0 / 0.07), oklch(0 0 0 / 0.45)),
        0 1px 2px light-dark(oklch(0 0 0 / 0.04), transparent),
        inset 0 1px 0 light-dark(transparent, oklch(1 0 0 / 0.07));
      --surface-shadow-md:
        0 6px 16px light-dark(oklch(0 0 0 / 0.08), oklch(0 0 0 / 0.55)),
        0 2px 4px light-dark(oklch(0 0 0 / 0.04), transparent),
        inset 0 1px 0 light-dark(transparent, oklch(1 0 0 / 0.08));
      --surface-shadow-lg:
        0 14px 32px light-dark(oklch(0 0 0 / 0.10), oklch(0 0 0 / 0.65)),
        0 4px 10px light-dark(oklch(0 0 0 / 0.05), transparent),
        inset 0 1px 0 light-dark(transparent, oklch(1 0 0 / 0.10));
    }
  }

  /* 3. Legacy Browser Fallback (Safari <= 17.4, older WebViews) */
  @supports not (color: light-dark(black, white)) {
    :root {
      --surface-shadow-xs: 0 1px 2px oklch(0 0 0 / 0.05);
      --surface-shadow-sm: 0 1px 3px oklch(0 0 0 / 0.08), 0 1px 2px oklch(0 0 0 / 0.04);
      --surface-shadow-md: 0 4px 12px oklch(0 0 0 / 0.08), 0 2px 4px oklch(0 0 0 / 0.04);
      --surface-shadow-lg: 0 12px 28px oklch(0 0 0 / 0.10), 0 4px 10px oklch(0 0 0 / 0.05);
    }

    .dark,
    [data-theme="dark"] {
      --surface-shadow-xs: 0 1px 2px oklch(0 0 0 / 0.35), inset 0 1px 0 oklch(1 0 0 / 0.06);
      --surface-shadow-sm: 0 2px 6px oklch(0 0 0 / 0.45), inset 0 1px 0 oklch(1 0 0 / 0.07);
      --surface-shadow-md: 0 8px 20px oklch(0 0 0 / 0.55), inset 0 1px 0 oklch(1 0 0 / 0.08);
      --surface-shadow-lg: 0 16px 36px oklch(0 0 0 / 0.65), inset 0 1px 0 oklch(1 0 0 / 0.10);
    }

    .light,
    [data-theme="light"],
    [data-color-mode="light"],
    .dark [data-color-mode="invert"],
    [data-theme="dark"] [data-color-mode="invert"],
    [data-color-mode="dark"] [data-color-mode="invert"] {
      --surface-shadow-xs: 0 1px 2px oklch(0 0 0 / 0.05);
      --surface-shadow-sm: 0 1px 3px oklch(0 0 0 / 0.08), 0 1px 2px oklch(0 0 0 / 0.04);
      --surface-shadow-md: 0 4px 12px oklch(0 0 0 / 0.08), 0 2px 4px oklch(0 0 0 / 0.04);
      --surface-shadow-lg: 0 12px 28px oklch(0 0 0 / 0.10), 0 4px 10px oklch(0 0 0 / 0.05);
    }

    [data-color-mode="dark"],
    :where(:root:not(.dark, [data-theme="dark"])) [data-color-mode="invert"],
    .light [data-color-mode="invert"],
    [data-theme="light"] [data-color-mode="invert"],
    [data-color-mode="light"] [data-color-mode="invert"] {
      --surface-shadow-xs: 0 1px 2px oklch(0 0 0 / 0.35), inset 0 1px 0 oklch(1 0 0 / 0.06);
      --surface-shadow-sm: 0 2px 6px oklch(0 0 0 / 0.45), inset 0 1px 0 oklch(1 0 0 / 0.07);
      --surface-shadow-md: 0 8px 20px oklch(0 0 0 / 0.55), inset 0 1px 0 oklch(1 0 0 / 0.08);
      --surface-shadow-lg: 0 16px 36px oklch(0 0 0 / 0.65), inset 0 1px 0 oklch(1 0 0 / 0.10);
    }
  }
}

```

### 3.5 Native Spacing & Layout Convention

Spacing relies on the universal `0.25rem` (`4px`) spatial multiplier (`--spacing: 0.25rem`) and native CSS Grid / Flexbox / `@container` queries. No custom semantic spacing tokens are introduced; governance is restricted solely to banning arbitrary pixel brackets (`p-[13px]`, `m-[19px]`, `gap-[7px]`, `rounded-[11px]`, `shadow-[...]`).

---

## 4. Cross-Socket Orchestration, Cascade Order & Namespace Map

### 4.1 Unified Host Loader & 4-Pass Deterministic Merge Precedence

All three compilers (`compileColor`, `compileType`, `compileMotion`) execute identical two-stage orchestration:

1. **Host Loader (Pure-JS `jiti` via `npx satisium build` / Browser Studio):** Resolves `preset` and walks `extends` file paths into an ordered plain-object array (`[preset?, ...ancestors, local]`), injecting `.woff2` buffers and `decompressWoff2` for Typography.
2. **Pure Compiler 4-Pass Merge (Later Passes Win Per Leaf Key):**
* **Pass 1 (`preset`):** Authoring-time base identity.
* **Pass 2 (`extends` chain):** Ancestor-to-leaf inheritance (`Global → Group → Sub-Group`).
* **Pass 3 (Local `*.config.ts`):** Repository-level overrides, custom modes/tokens/roles/intents, and adapter toggles.
* **Pass 4 (`scopes.<name>`):** Surface-specific overrides and exclusive definitions (`app`, `landing`), resolved completely against Passes 1–3 (plus cycle-checked `extendsMode` in Color) before emission.



### 4.2 Host-Owned 12-Layer Cascade Wiring (`src/styles/globals.css`)

Core `*.generated.css` files and `surface.css` contain zero host framework directives. Plain HTML/CSS projects import them directly. Tailwind CSS v4 hosts declare the unified 12-layer cascade order once on line 1 of `src/styles/globals.css`, layer `.typeset` Markdown prose inside `type.base` before `type.generated.css` so `[data-type-resume]` restores embedded UI widgets cleanly, and map `surface.css` inside `@theme inline` with zero cycles:

```css
@layer theme, base, surface, color.base, type.base, type.role, motion.base, components, color.safety, type.safety, motion.safety, utilities;

@import "tailwindcss";
@import "./surface.css";

@import "./color/color.generated.css";
@import "./color/color.tailwind.css";

@import "./typeset.css" layer(type.base);
@import "./type/type.generated.css";
@import "./type/type.tailwind.css";

@import "./motion/motion.generated.css";
@import "./motion/motion.tailwind.css";

/* Cycle-free mapping of static surface.css tokens to Tailwind v4 rounded-* and shadow-* */
@theme inline {
  --radius-sm: var(--surface-radius-sm);
  --radius-md: var(--surface-radius-md);
  --radius-lg: var(--surface-radius-lg);
  --radius-xl: var(--surface-radius-xl);
  --shadow-xs: var(--surface-shadow-xs);
  --shadow-sm: var(--surface-shadow-sm);
  --shadow-md: var(--surface-shadow-md);
  --shadow-lg: var(--surface-shadow-lg);
}

```

**Cascade Guarantees:**

* `surface` sits above `base` and below `components` so component-local overrides remain predictable without unlayered styles breaking utilities or safety layers.
* `type.role` always beats `type.base` (16-property semantic roles cleanly override UI tags).
* `typeset.css` layered before `type.generated.css` keeps Markdown prose isolated inside `.typeset` while allowing `[data-type-resume] tag` `(0,1,1)` to restore UI typography on embedded widgets.
* `color.safety`, `type.safety`, and `motion.safety` sit strictly above `components`, guaranteeing `prefers-contrast: more`, coarse-pointer iOS zoom safety, `:lang(...)` / `[data-type-ugc]` / `.truncate` / `line-clamp-*` guards, and `prefers-reduced-motion: reduce` override components with zero `!important`.
* `utilities` sit at the top so explicit one-off utility overrides remain deterministic.

### 4.3 Collision-Free HTML Attribute Namespace Map

| Socket | Reserved HTML Attributes | Valid Standard Values |
| --- | --- | --- |
| **Color v1.6** | `data-color-scope`, `data-color-mode` *(plus `.{mode}` & `[data-theme="{mode}"]` root interop)* | `<configured scopes>`, `<configured 1..N modes>` \| `"invert"` |
| **UI Typography v1.9** | `data-type-scope`, `data-type-role`, `data-type-container`, `data-type-ugc`, `data-type-ignore`, `data-type-resume`, `data-type-truncate` | `<configured scopes>`, `<configured roles>`, boolean attributes |
| **Motion v1.6** | `data-motion-scope`, `data-motion-adapter`, `data-motion-discrete`, `data-motion-hero` | `<configured scopes>`, `"surface"` \| `"overlay"`, boolean attributes |

Attributes never collide across sockets or with headless UI libraries (`data-state`, `data-side`, `data-open`, `data-entering`, `data-placement`, `data-disabled`).

---

## 5. End-User UX, Runtime Resilience & Progressive Adoption DX

### 5.1 Built-In End-User UX Guarantees

Every application consuming this standard inherits production polish directly from the compiled contract:

* **Zero Visual Jitter on Load:** Single-baseline SFNT-calibrated `.woff2` fallback metrics (or `next/font/google`) + `type.preload.json` prevent font-swap CLS; CSS-only `[data-motion-hero]` keyframes paint above-the-fold heroes immediately during SSR with zero `opacity: 0` hydration stall; `svi` fluid clamps stop mobile URL-bar jitter.
* **Optical & Tactile Precision:** Progressive `text-box-trim` centers badges, buttons, and display headings optically; dark-scheme modes (`dark`, `dim`, `midnight`, `invert`) swap drop shadows for deep depth plus `1px` top-edge specular rim highlights automatically; native scrollbars and pickers follow `color-scheme`; button clicks respond with disabled-guarded `.motion-press` feedback; popovers and drawers exit 28% faster than they enter (`exitRatio: 0.72`).
* **Accessibility & Global Script Resilience:** Coarse-pointer inputs enforce at least `16px` (`1rem`) to block involuntary iOS Safari focus zoom; non-Latin scripts (`ar`, `hi`, `ja`, `zh`, `ko`, etc.) retain full diacritic clearance and quarantined unitless leading floors without breaking localized buttons or `.typeset` Markdown prose; single-line and multi-line clamped headings never clip descenders; `prefers-contrast: more` boosts borders/muted ink per cell statically while preserving hue; and `prefers-reduced-motion: reduce` replaces spatial travel with calm `120ms` crossfades that never stall modal unmounts.

### 5.2 Real-World Runtime & Tooling Edge-Case Mitigations

1. **SSR Theme-Switch Flash (FOUC / FOUC-T):** Because `color.generated.css` binds natively to `next-themes` (`class` / `data-theme`) and `modeStrategy: "media" | "auto"`, SSR hosts must apply initial theme classes/attributes before first paint (via `next-themes` blocking inline script or SSR cookie) and verify pre-hydration HTML in Playwright.
2. **Rapid Toggle / Headless Unmount Races:** Rapidly opening and closing animated dialogs or popovers can stall unmount state machines if exit timers or reduced-motion rules suppress `animationend`/`transitionend`. Keeping reduced motion at `120ms` (never `0ms` / `0.001ms !important`) and testing rapid open/close/interrupt cycles across normal and reduced motion prevents stuck overlays.
3. **Font Metric Fallback Variance:** Self-hosted `.woff2` single-baseline calibration (`Arial` / `Times New Roman` / `Courier New`) and `next/font/google` + `hostVar` deliver tight CLS protection; plain HTML `<link>` Google Fonts omit binary parsing and should be visually verified on target OSes when strict zero-CLS is required.
4. **Watcher / Hook File-Write Races:** Running `design:dev`, automated post-edit `verify:design:fast` hooks, and `tsc` simultaneously can read partial files unless CLI/build writes are atomic (write temp file → rename) and file watchers debounce rapid saves.
5. **Cross-Browser Feature Quirks:** `text-box-trim`, `linear()`, `light-dark()`, and opt-in `@scope` are validated via real computed-style assertions across **Chromium, WebKit, and Firefox** before locking any compiler release.

### 5.3 Three-Level Progressive Adoption Ladder & Lifecycle DX

Developers never have to adopt the entire stack on Day 0:

| Adoption Level / Lifecycle Stage | Command / Mechanism | Developer Experience |
| --- | --- | --- |
| **Level 1 — Drop-In `shadcn` Anti-Drift (`/ds/guard.json`)** | `npx shadcn@latest add @satisium/guard` *(or `https://r.satisium.com/ds/guard.json`)* | Installs **only** universal `~/scripts/check-design-contract.mjs` (in `shadcn` auto-detect mode) and all 5 collision-free skills (`~/.agents/skills/{design-contract,color,typography,motion,ui-port}/SKILL.md`) onto an existing `shadcn` repo in 10 seconds—never shipping `~/AGENTS.md` and requiring zero CSS migration. |
| **Level 2 — Single-Socket Upgrade** | `npx shadcn@latest add @satisium/color` *(or `type`, `motion`, `surface` via `/ds/{name}.json`)* | Installs strictly the requested socket (`styles/<socket>/*`, `*.contract.json`, opt-in `*.tailwind.css`, matching `~/.agents/skills/*/SKILL.md`) plus the identical universal `~/scripts/check-design-contract.mjs` without overwriting previously installed sockets or hardcoding `~/src/`. |
| **Level 3 — Full Compiled System & Preset Swap Isolation** | `npx satisium init [preset]` *(or `npx shadcn@latest add @satisium/system` / `@satisium/preset-neutral` / `@satisium/preset-editorial`)* | `init` composes `/ds/guard.json` + `/ds/preset-<name>.json`, auto-detects `src/` vs. root and framework (Next.js, Vite, Astro, SvelteKit, plain HTML), wires `globals.css` line-1 `@layer` order + `package.json` scripts, and optionally installs `.claude/settings.json` post-edit hook. Hot-swapping `preset-neutral` ↔ `preset-editorial` replaces **only** `styles/*` outputs with zero script/skill clobbering and **0** runtime dependencies. |
| **Rapid 0→1 Exploration** | `npx satisium dev` + `--warn` | Debounced atomic recompiler watches `design-system/*.config.ts`; `--warn` makes the contract checker advisory during early exploration; `--changed` ratchets brownfield repos incrementally. |
| **External Component Porting** | `npx satisium adopt <path>` + `~/.agents/skills/ui-port/SKILL.md` | Mechanically rewrites pasted `shadcn/ui`, Base UI, Magic UI, Origin UI, or Aceternity UI components onto semantic color tokens, bare tags / Compact App Micro-Scale roles, `motion-micro motion-press`, and `data-motion-adapter`, looping against `verify:design:fast` to hit 0 violations. |
| **Year 2 — Non-Destructive Evolution** | Hot-swap preset via `/ds/preset-*.json` or edit `*.config.ts` → `npx satisium build` | Replaces `*.generated.*`, `*.contract.json`, and `surface.css` atomically. Component JSX remains completely untouched—zero merge conflicts. |

---

## 6. Deterministic AI Governance (Three-Ring Anti-Drift Loop)

Prompt instructions alone achieve roughly 85–90% compliance and degrade across long context windows. This standard closes the remaining gap with a **Three-Ring Anti-Drift Loop** built on open agent standards (`SKILL.md` progressive disclosure and optional sentinel-bounded `AGENTS.md` pointers):

### 6.1 Ring 1 — Live Manifest Headers + Five Collision-Free Unbranded Skills

* **At-Most-20-Line Manifest Headers:** Lines 1–20 of `color.generated.css`, `type.generated.css`, and `motion.generated.css` serve as the compact live source of truth (~300 tokens)—listing all registered modes, tokens, micro-scale roles, utilities, `Scope "<name>" ONLY` boundaries, and rules.
* **Five Collision-Free Skills (`~/.agents/skills/{design-contract,color,typography,motion,ui-port}/SKILL.md`):** Registry items never ship `~/AGENTS.md` (to avoid clobbering existing repo instructions); instead they ship 5 collision-free skills that instruct agents to read lines 1–20 of the generated CSS, follow craft and prose-separation rules, and execute `npm run verify:design:fast`. *(Optional `npx satisium init` safely appends a 3-line pointer block inside `<!-- design-contract:start -->` markers in `AGENTS.md`.)*

### 6.2 Ring 2 — Deferred `.d.ts` Augmentation (Dropped for v1)

**v1 drops generated `.d.ts` augmentation** (`color.generated.d.ts`, `type.generated.d.ts`, and `motion.generated.d.ts` are not emitted in v1). TypeScript safety in v1 comes from strict config types in `packages/core` and `motion.generated.ts`, with `.d.ts` attribute augmentation deferred post-v1 if needed; Ring 1 Skills and Ring 3 `~/scripts/check-design-contract.mjs` remain active.

### 6.3 Ring 3 — Universal Sidecar-Driven Sub-300ms Tokenizer (`~/scripts/check-design-contract.mjs`)

All installed sockets execute through **one identical universal zero-dependency Node script** (`~/scripts/check-design-contract.mjs`) powered by a lightweight lexer/tokenizer (skipping comments, inline SVG attributes like `fill="#000"`, and non-class string literals) in a single filesystem pass:

* **Dual-Path Sidecar Auto-Discovery & `contractVersion` Guard (`<2ms`):** Discovers `*.contract.json` automatically in **both** `styles/{color,type,motion}/` and `src/styles/{color,type,motion}/` via `JSON.parse()` to activate exact rules for whichever sockets are installed—validating `"contractVersion": 1` (exiting `2` with `npx shadcn@latest add @satisium/guard` if an older checker encounters a higher `contractVersion`). Surface bracket checks (`rounded-[...]`, `shadow-[...]`) gate strictly on `styles/surface.css` or `src/styles/surface.css` presence on disk (zero coupling to `motion.contract.json`). When no `*.contract.json` exists (standalone `https://r.satisium.com/ds/guard.json` install), it activates default `shadcn` anti-drift auto-detect mode.
* **Two Execution Speeds (`package.json`):**
* `npm run verify:design:fast` → `node scripts/check-design-contract.mjs` — Runs in **less than 300ms** for automated post-edit AI harness hooks.
* `npm run verify:design` → `tsc --noEmit && node scripts/check-design-contract.mjs` — Full compile-time + mechanical gate for CI and pre-commit.


* **Flags & Built-In `ignorePaths`:** Supports `--changed` / `--staged` (git-diff ratchet) and `--warn` (non-blocking prototyping), ignoring `**/emails/**`, `**/opengraph-image.*`, `**/*.test.*`, `design-system/**`, `styles/*/*.generated.*`, `src/styles/*/*.generated.*`, `styles/surface.css`, `src/styles/surface.css`, `styles/typeset.css`, and `src/styles/typeset.css` by default.
* **Unified Enforcement Surface:**
* **Color:** Raw `#hex`/`rgb()`/`hsl()`/`oklch()` literals, inline color styles, unregistered Tailwind palettes (`bg-zinc-*`), arbitrary color brackets (`bg-[#...]`), bare opaque `bg-white`/`text-black` (translucent scrims configurable via `allowBlackWhiteScrims`), manual `dark:*` color overrides, and cross-scope `paths` violations.
* **UI Typography:** Raw `font-size`/`line-height`/`letter-spacing`/`font-family`, inline type styles, Tailwind `text-xs`..`text-9xl` / `text-[...]` / `leading-*` / `tracking-*` (color, alignment, wrapping, `truncate`, and `line-clamp-*` permitted), and cross-scope role `paths` violations.
* **Motion & Static Surface/Spacing:** `transition-all` / `transition: all`, layout animations (`width`, `height`, `top`, `left`, `margin`, `padding`), raw `duration-*`/`ease-*` and arbitrary timing brackets, inline magic spring objects, nuclear `0.001ms !important` resets, cross-scope `data-motion-hero` / `motionLandingPresets` leaks, and arbitrary spacing/surface brackets (`p-[...]`, `gap-[...]`, `rounded-[...]`, `shadow-[...]`).


* **Auditable Escape Hatches:** `// color-engine-ignore: <reason>`, `// type-engine-ignore: <reason>`, and `// motion-engine-ignore: <reason>` allow intentional signature exceptions with explicit inline rationale.

---

## 7. Preset Conformance Standard & Ecosystem Comparison

### 7.1 Full System Pack Conformance Contract

A shareable or commercial **Full System Pack** is strictly **pure declarative JSON** (zero arbitrary user code, zero inlined `.woff2` binaries) composed from four atomic socket contracts that hot-swap into any conforming project with zero JSX edits:

1. **`color.preset.json`** — Satisfies **Color v1.6** (`1..N` declared modes with `scheme` & `default`, complete tokens for its declared `standard` floor—`"shadcn"` for Marketplace packs—cycle-free aliases, valid `oklch()`, native `color-scheme`, per-cell static high-contrast compatibility, and passing WCAG AA core contrast metadata).
2. **`type.preset.json`** — Satisfies **UI Typography v1.9** (`sans` & `mono` slots, lean Tier 1 UI tag floor `h1`–`h6`/`p`/`small`/`code`/form controls, 7-role Compact App Micro-Scale, WCAG 1.4.4 fluid ratios, and single-baseline calibrated fallback metrics or `hostVar` / Google Fonts definitions; commercial fonts declared strictly as Bring-Your-Own-License slots).
3. **`motion.preset.json`** — Satisfies **Motion v1.6** (6 core intents, 3 core springs, 2 core curves, locked analytical ODE solver conformance, sub-300ms perceptual ceiling, `0.95`–`0.98` scale floor, pre-computed perceptual exits, compositor-only hygiene, `120ms` event-safe reduced motion).
4. **`surface.css` (v1.3)** — Wrapped in `@layer surface`, defining `--radius`, derived `--surface-radius-*` steps, and `light-dark()` + legacy fallback `--surface-shadow-*` elevation tokens synced automatically to Color v1.6 `color-scheme`.

*(See **Paper 5: `satisium/design-system` Platform Architecture Specification** for the complete monorepo layout (`packages/{core,checker,presets,registry,cli}`, `apps/web`, `fixtures/`), Two-Hat Isolation Rule, pure-function Virtual File Map → `shadcn` `registry-item.json` pipeline, `https://r.satisium.com/ds/{name}.json` Stage 1 static + Stage 2 Edge Gateway + Wave 2 Private KV/D1 → R2 + Wave 3 D1/R2 marketplace architecture, Browser Authoring Studios, and ecosystem deployment model.)*

### 7.2 Architectural Comparison Matrix

| Capability | Master Design System Standard (v1.5) | `shadcn/create` (`init` / `apply`) | Traditional Token Pipelines (Style Dictionary / npm) |
| --- | --- | --- | --- |
| **Ownership & Brand Neutrality** | Copy-owned, 100% unbranded source via static `registry-item.json` (0 runtime deps). | Copy-owned components & CSS via CLI. | Versioned npm packages (`node_modules` lock-in). |
| **Progressive Adoption** | 3-level ladder starting with 10-second `/ds/guard.json` AI anti-drift on existing `shadcn` repos. | Project init / preset apply. | Requires full pipeline setup upfront. |
| **Runtime Themes (`1..N`)** | 1-mode (zero bloat), 2-mode, or N runtime themes (`sepia`, `dim`, `midnight`) with native `next-themes` interop & `surface.css` `light-dark()` sync. | Binary `:root` + `.dark` variables. | Manual theme files without inversion/scope parity. |
| **Ecosystem Extensibility** | Pluggable `standard` validators (`shadcn` default, `minimal`, `none`, custom) + pure `adapter` emitters (Tailwind v4, DTCG, M3, etc.). | Tied to `shadcn` naming & JSX templates. | Unvalidated raw token dictionaries. |
| **Non-Destructive Theme Swaps** | Replaces `styles/*` (`*.generated.*`, `*.contract.json` & `surface.css`) only; scripts, skills & component JSX untouched. | Rewrites component Tailwind classes, risking custom edit collisions. | Package upgrades and breaking variable migrations. |
| **UI vs. Markdown Prose Isolation** | Strict two-engine split: lean UI floor + `.typeset` quarantine across base & safety + real-specificity `[data-type-resume]`. | Manual `@tailwindcss/typography` plugin setup. | No built-in prose quarantine or widget restoration. |
| **Multi-Surface Scoping (`app` vs. `landing`)** | Full `Scope × Mode` Complete Scope Emission + sibling resets + `color-scheme` + nested invert parity + sidecar `paths` checks. | Single global theme per repository. | Manual multi-build outputs without nested DOM isolation. |
| **Typography & Motion Physics** | `.woff2` single-baseline SFNT calibration + `hostVar` (`next/font`), 7-role micro-scale, closed-form ODE `linear()` + pre-computed perceptual exits + `motion` JS parity. | Wires `--font-*` variables; no binary CLS parser or physics solver. | Raw size/duration tokens; no SFNT parser or ODE solver. |
| **Framework Portability** | 100% pure W3C CSS core; Tailwind v4 is strictly an opt-in adapter with clean cascade layering. | Coupled to React + Tailwind CSS. | Multi-platform outputs requiring build pipeline setup. |
| **Post-Edit AI Drift Control** | Manifest Headers + 5 collision-free `SKILL.md` files + strict config types in `packages/core` (v1 drops `*.generated.d.ts`) + `*.contract.json` (`contractVersion: 1`) + universal `<300ms` tokenizer (`--changed`/`--warn`). | Install-time CLI/MCP guidance; no post-edit verification gate. | None built-in. |

---

## 8. Reference Consumer Repository, Consumption Blueprint & Master Conformance Gate

### 8.1 Complete Unbranded Consumer Project Inventory (Full-Suite + Tailwind v4 Adapter, Split-Target Layout)

```text
consumer-app/
├── package.json                            # 0 runtime design-system deps; verify:design:fast, verify:design (optional design:build / design:dev)
├── components.json                         # Optional external registry origin (@satisium -> https://r.satisium.com/ds/{name}.json) — removable after install
├── .claude/settings.json                   # Optional post-edit hook running `npm run verify:design:fast` (plus optional AGENTS.md sentinel pointer via `npx satisium init`; never shipped by registry)
│
├── design-system/                          # [LAYER 1: AUTHORING — Optional in Static-Only Mode; compiled via `npx satisium build` (jiti)]
│   ├── color.config.ts                     # Pure-JS jiti loaded; zero runtime deps
│   ├── type.config.ts
│   ├── motion.config.ts
│   └── surface.config.ts                   # Optional thin static template config (`--radius` anchor only; zero AST/token compiler)
│
├── styles/                                 # [LAYER 2: RUNTIME CONTRACT — Split-Target: omits `~/` so shadcn resolves to `src/styles/` or `styles/`]
│   ├── globals.css                         # Host 12-layer order + @imports + cycle-free surface @theme inline
│   ├── surface.css                         # Static v1.3 (@layer surface) --radius & light-dark() --surface-shadow-*
│   ├── typeset.css                         # Optional dedicated Markdown prose stylesheet (layered in type.base)
│   ├── color/
│   │   ├── color.generated.css             # Pure W3C CSS + <=20-line Manifest
│   │   ├── color.contract.json             # Checker sidecar (`contractVersion: 1`, `specVersion: "1.6"`, <2ms JSON.parse)
│   │   └── color.tailwind.css              # Opt-in Tailwind v4 adapter
│   ├── type/
│   │   ├── type.generated.css              # Pure W3C CSS + <=20-line Manifest
│   │   ├── type.preload.json               # Critical .woff2 preload descriptors
│   │   ├── type.contract.json              # Checker sidecar (`contractVersion: 1`, `specVersion: "1.9"`, <2ms JSON.parse)
│   │   └── type.tailwind.css               # Opt-in Tailwind v4 adapter
│   └── motion/
│       ├── motion.generated.css            # Pure W3C CSS + <=20-line Manifest + self-contained .motion-* in @layer motion.base
│       ├── motion.generated.ts             # ~1 KB zero-import pure-data physics for `motion`
│       ├── motion.contract.json            # Checker sidecar (`contractVersion: 1`, `specVersion: "1.6"`, <2ms JSON.parse)
│       └── motion.tailwind.css             # Opt-in Tailwind v4 @utility overrides in @layer utilities
│
├── ~/.agents/skills/                       # [LAYER 3: AI STEERING — 5 Collision-Free Unbranded Skills (`~/` root target)]
│   ├── design-contract/SKILL.md
│   ├── color/SKILL.md
│   ├── typography/SKILL.md
│   ├── motion/SKILL.md
│   └── ui-port/SKILL.md
│
└── ~/scripts/
    └── check-design-contract.mjs           # [LAYER 4: MECHANICAL GATE] Universal <300ms tokenizer (--changed, --warn; dual-path `styles/` + `src/styles/`)
```

### 8.2 End-to-End Consumption Blueprint (Multi-Mode `next-themes` + App UI + `motion` + `.typeset` Prose + Resumed Inverted Widget)

```tsx
// app/layout.tsx — Root multi-mode provider + reduced-motion parity
import { ThemeProvider } from "next-themes";
import { MotionConfig } from "motion/react";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider attribute="class" defaultTheme="light" themes={["light", "sepia", "dark", "dim"]}>
      <MotionConfig reducedMotion="user">{children}</MotionConfig>
    </ThemeProvider>
  );
}

```

```tsx
// src/components/app/release-panel.tsx
"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { motionPresets } from "@/styles/motion/motion.generated";

export function ReleasePanel() {
  const [open, setOpen] = useState(false);

  return (
    <div className="space-y-6">
      {/* 1. App UI Surface: Color v1.6 + UI Type v1.9 + Motion v1.6 + Surface v1.3 */}
      <section className="rounded-lg border border-border bg-card p-6 shadow-sm">
        <span data-type-role="eyebrow" className="text-muted-foreground">
          Contract v1.5
        </span>

        <div className="mt-2 flex items-baseline justify-between gap-4">
          <span data-type-role="kpi">99.98%</span>
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            className="motion-micro motion-press rounded-md bg-primary px-3 py-1.5 text-primary-foreground"
          >
            Inspect Build
          </button>
        </div>

        <AnimatePresence>
          {open && (
            <motion.div
              {...motionPresets.surface("bottom", { style: { minWidth: 240 } })}
              className="mt-3 rounded-md border border-border bg-popover p-3 text-popover-foreground shadow-md"
            >
              <h3 data-type-role="title-sm">Zero-Drift Build</h3>
              <p data-type-role="body-xs" className="mt-1 text-muted-foreground">
                Verified in 180ms across 300 files.
              </p>
            </motion.div>
          )}
        </AnimatePresence>
      </section>

      {/* 2. Markdown Prose Quarantine (.typeset) + Embedded Interactive UI Widget ([data-type-resume]) */}
      <article className="typeset">
        <h2>Why UI Type and Prose Stay Separate</h2>
        <p>Long-form prose owns document margins, lists, blockquotes, and reading rhythm.</p>

        {/* Interactive widget inside Markdown cleanly restores UI typography & inverted elevation */}
        <aside
          data-type-resume
          data-color-mode="invert"
          className="rounded-lg border border-border bg-card p-4 shadow-sm"
        >
          <span data-type-role="eyebrow" className="text-muted-foreground">Live Widget</span>
          <h3 data-type-role="title-sm" className="mt-1">Try Any Theme Mode</h3>
          <p data-type-role="body-sm" className="mt-1 text-muted-foreground">
            Native scrollbars, light-dark() specular rims, and UI roles stay isolated from prose.
          </p>
        </aside>
      </article>
    </div>
  );
}

```

### 8.3 Master Conformance Gate (Pass / Fail Verification Criteria)

No downstream dogfood application, live product migration, or authoring Studio ships until the headless engine passes every conformance criterion below:

1. **Pure W3C CSS Core, Unbranded Output & Layered Surface:** `color.generated.css`, `type.generated.css`, `motion.generated.css`, and `surface.css` (`@layer surface`) contain zero `@theme`, `@utility`, Tailwind directives, host framework layer names, or vendor brand lock-in; host Tailwind v4 mappings use cycle-free `--surface-radius-*` and `--surface-shadow-*` bindings.
2. **Host Loader / Pure Compiler Determinism:** `compileColor`, `compileType` (with injectable `.woff2` Brotli decompressor), and `compileMotion` accept strictly plain resolved chains, compile cleanly in browser bundles with zero Node polyfills, and emit byte-for-byte identical outputs across CLI and browser runs via the 4-pass merge (`preset` → `extends` → local → `scopes` + `extendsMode`).
3. **Safe Compatibility Default:** Color v1.6 and UI Typography v1.9 default to universally compatible standard selectors (`scopeMode: "selectors"`), reserving `@scope` strictly for explicit opt-in (`scopeMode: "scope"`); `surface.css` v1.3 pairs `@supports (color: light-dark(black, white))` with a `@supports not` 4-pass legacy fallback.
4. **Verified Cross-Browser Invariants (Playwright Across Chromium, WebKit & Firefox):**
* **Color v1.6 & Surface v1.3:** 1-mode config emits zero unused mode CSS; `1..N` modes (`light`, `sepia`, `dim`, `dark`) switch seamlessly via `next-themes` across both `app` and `landing` scopes; every block emits `color-scheme: light | dark`; `surface.css` `light-dark()` shadows and specular rims track all custom modes and nested inversions automatically; forced-mode parent → scoped child, scoped descendant inversion (preserving `--hero-glow`), and local double-inversions resolve cleanly; `@layer color.safety` emits per-cell hue-preserving static `oklch()` literals (`>= 7.0:1` muted ink, `>= 3.0:1` borders, deduplicated, zero cyclic aliases).
* **UI Typography v1.9:** Tier 1 UI floor covers strictly `h1`–`h6`, `p`, `small`, `code`, and form controls (never `ul`/`ol`/`li`/`pre`/`blockquote`); single-baseline SFNT fallback calibration matches rendered advance width; `.typeset` quarantine applies across both `type.base` and `type.safety`; `[data-type-resume] tag` carries real `(0,1,1)` specificity; N-scope exclusive roles neutralize cleanly via generalized `revert-layer`; native `:lang(...)` respects inner `lang="en"` and applies unitless `max(var(--_type-leading, 1.5), var(--type-leading-min))` strictly to quarantined UI text tags and roles (never `*`, never `.typeset` prose); `.truncate`, `[class*="line-clamp-"]`, and `[data-type-truncate]` disable `text-box-trim`; coarse-pointer inputs compute at least `16px`.
* **Motion v1.6:** Closed-form analytical ODE solver satisfies locked settling (`<= 0.001`), perceptual (`95%`), RDP ($\varepsilon = 0.002$, $\le 32$ points, strictly monotonic for $\zeta \ge 1$), and least-squares Bézier fallback constants; pre-computed perceptual exit tokens (`--motion-surface-exit`, `--motion-overlay-enter/exit`, `--motion-drawer-exit`) match `TRANSITIONS_BY_SCOPE` 1:1 with zero runtime `calc()` on $T_{\text{settle}}$; `.motion-micro` + `.motion-press` compose cleanly via `:where(.motion-press)` with disabled guards; `motion.generated.css` always emits self-contained `.motion-*` rules in `@layer motion.base`, cleanly overridden by `@utility motion-*` in `@layer utilities` when `motion.tailwind.css` is imported; `motionPresets.surface(side, { style })` preserves `transformOrigin`; nested foreign scopes neutralize `[data-motion-hero]`; and `prefers-reduced-motion: reduce` collapses every timing token cleanly to `120ms` preserving rapid toggle and unmount callbacks.


5. **Sidecar-Driven `<300ms` Governance & Zero Runtime Deps:** Zero runtime design-system packages in `package.json`; accurate up-to-20-line Manifest Headers; valid `*.contract.json` (`"contractVersion": 1`) sidecars (v1 drops `*.generated.d.ts`); identical universal tokenizer `~/scripts/check-design-contract.mjs` supporting dual-path discovery (`styles/` and `src/styles/`), surface bracket checks gated on `surface.css` presence, and standalone `/ds/guard.json` `shadcn` auto-detect mode, achieving 0 false positives on noisy corpora (SVGs, `emails/`, `opengraph-image.tsx`), 100% catch rate on planted violations, and less than 300ms runtime across 300 files.
6. **30-Primitive Adoption, Preset Hot-Swap & Live AI Gate:** Running `npx satisium adopt` + `~/.agents/skills/ui-port/SKILL.md` across 30 external UI primitives passes `verify:design` with 0 violations and 0 visual regressions; swapping between two contrasting Full System Packs (`preset-neutral` ↔ `preset-editorial`, styles-only) requires 0 JSX edits; and autonomous AI agent UI generation lands at 0 contract violations via Manifest Headers, the 5 collision-free skills, and the post-edit hook.

---
