
**Document Type:** Production System Architecture, Compiler & Preset Conformance Specification

**Version:** 1.7 (Production Specification — Pure Web Platform Core + Host Loader / Pure Compiler Split + Closed-Form Analytical ODE Solver With Locked Numerical Constants + Pre-Computed Perceptual Exit Parity + Composable `.motion-press` + Built-In `panel` Intent (`flank`, `collapse`, `stage`) + `withReducedBlur()` Helper + Centered-Dialog `distancePx: 0` Clean Sign Parity + Self-Contained Base Utilities & Clean Tailwind v4 Override + Safe `style` Preset Merging + `motion.contract.json` Sidecar + 100% Unbranded Consumer Contract)

**Target Audience:** Design Engineers, Frontend Architects, Design Systems Leads, Platform Engineers, AI Coding Agents

**Runtime Footprint:** 0 KB JavaScript Default (Pure W3C CSS Core) + ~1 KB Opt-In Pure-Data TypeScript Physics Module (`motion.generated.ts`, Zero Imports)

**Distribution Model:** Strict Copy-Owned, 100% Unbranded Source Files via Open Static JSON Registry (`shadcn` `registry-item.json` Schema — Zero Runtime `node_modules` Dependencies)

> [!NOTE]
> **Motion Engine v1.7 Updates:**
> - **Built-in `panel` intent (CSS + JS parity):** Emits `--motion-panel-flank`, `--motion-panel-collapse`, `--motion-panel-stage`, and `--motion-panel-ease` in `motion.generated.css` (collapsed to `--motion-reduced-duration` in `@layer motion.safety`) alongside `motionPanelTransitions` in `motion.generated.ts`. Configurable via optional `panel: { flankMs, collapseMs, stageMs, curve }`. Defaults to `sheet` curve if present, else `inOut`.
> - **`withReducedBlur(variants, reduced)`:** Emitted directly from `motion.generated.ts` to strip animated `filter: blur(...)` transitions while keeping opacity, scale, and transform cues intact when `prefers-reduced-motion` is active.
> - **Centered-dialog `distancePx: 0` fix:** `SURFACE_DIRECTION` normalizes `-0` to `0` so centered overlays (`surface.distancePx: 0`) emit clean zero offsets in JS and CSS.

## 0. Project Context, Architectural Boundaries & Explicit Non-Goals

### 0.1 Core Problem Statement

UI motion is the most inconsistent and fragile layer in modern frontend repositories. Codebases routinely mix arbitrary Tailwind durations (`duration-150`, `duration-200`, `duration-300`), destructive `transition-all` declarations that animate layout properties, mismatched CSS easing curves alongside inline Framer Motion spring numbers (`stiffness: 350, damping: 25`), sluggish 500ms popover animations that make dashboards feel heavy, SSR hero animations that stall content at `opacity: 0` before hydration, and nuclear `0.001ms !important` reduced-motion resets that silently break Radix/Base UI `animationend` unmount callbacks.

This specification extracts Functional UI and Brand Motion into a standalone, framework-agnostic **Two-Phase Compiler Contract**:

- **Authoring Time (Unrestricted Craft):** Zero artificial limits while sculpting—any spring parameters (`stiffness`/`damping`/`mass` or perceptual `visualDuration`/`bounce`), any Bézier curves, customizable `exitRatio`, unlimited custom and scope-exclusive intents, opt-in headless overlay adapters (`radix`, `base-ui`, `react-aria`, native `popover`), fractal `extends` inheritance (`Global → Group → Sub-Group → App`), and distinct surface scopes (`app` vs. `landing`).
- **Consumption Time (Sealed Determinism):** Once compiled, spring differential equations, settled durations, pre-computed perceptual exit timings, atomic CSS utilities, JS physics tuples, directional preset factories, vestibular safety, and checker metadata freeze into lightweight, copy-owned, unbranded source files (`motion.generated.css`, `motion.generated.ts`, `motion.contract.json`, and optional `motion.tailwind.css`; v1 drops `*.generated.d.ts`). Developers and AI agents consume registered intents strictly—never writing `transition-all`, raw `duration-*` / `ease-*` utilities, layout animations, or inline magic spring tuples.

### 0.2 Universal Public Standard, Unbranded Consumer Code & Compiler Delivery

- **Universal Public Standard (Zero Brand Lock-In):** The declarative schema, browser-isomorphic pure-TS compiler (`compileMotion`), compiled W3C CSS contract, pure-data TS physics exports, and zero-drift governance loop are a universal public standard for any developer or organization on any web stack. Every file installed into a consumer repository is **100% unbranded** (`design-system/motion.config.ts`, `styles/motion/*`, `~/scripts/check-design-contract.mjs`, `~/.agents/skills/motion/SKILL.md`). Third-party branding appears only as the optional external registry/CLI origin (`https://r.satisium.com/ds/*` / `npx satisium`)—never inside the consumer's source tree or `package.json` (and the registry never ships `~/AGENTS.md`).
- **Sparse, Opt-In Posture:** Silence is the default. Roughly 90% of DOM elements never animate. Motion is applied deliberately to clarify spatial continuity, state transitions, and tactile feedback—never as ambient visual noise.
- **Pure Web Platform CSS Core + Pragmatic JS Physics Exception:**
    - Core `motion.generated.css` emits strictly W3C standard CSS (`@layer motion.base, motion.safety;`, CSS `linear()` springs inside `@supports`, `cubic-bezier()` fallbacks, pre-computed perceptual timings, keyframes, overlay adapters, and reduced-motion safety) handling ~80% of functional UI motion at **0 KB JS**.
    - For capabilities static CSS cannot compute accurately—velocity-preserving mid-motion gesture interruption, drag/flick release velocity, shared-element FLIP layout transitions (`layoutId`), and coordinated React unmount choreography (`<AnimatePresence>`)—the compiler emits `motion.generated.ts` (~1 KB, zero imports, pure data) shaped directly for `motion` (`motion/react`, `motion-v`), plus an opt-in `waapi: true` Web Animations API export for vanilla/non-`motion` stacks.
- **Two Zero-Runtime-Dependency Consumption Modes:**
    1. **Static-Only / Registry Consumer Mode:** Installs strictly compiled outputs (`motion.generated.css`, `motion.generated.ts`, `motion.contract.json`, opt-in `motion.tailwind.css`, `SKILL.md`, and universal `~/scripts/check-design-contract.mjs`). Zero local compiler, zero config file, zero npm dependencies. Users customize visually in browser Studios and hot-swap via static `/ds/*.json` registry snapshots (`https://r.satisium.com/ds/{name}.json`).
    2. **Local Authoring Mode:** Adds `design-system/motion.config.ts` (typed optionally via `@satisium/design-core` in `devDependencies` or plain `satisfies` / JSDoc), compiled locally via one-shot `npx satisium build` / `dev` (invoking `packages/cli` + `packages/core` Host Loader via pure-JS `jiti`). In both workflows, production `dependencies` carry **zero** design-system runtime packages.
- **Visual Authoring Studios & Curve Tools Stay Cleanly Decoupled:** Browser-based motion studios import the exact same pure-TypeScript `compileMotion()` package client-side (never maintaining a diverging copy) to tune system physics and export universal copy-owned files or static registry snapshots. Standalone curve workbenches remain focused strictly on curve preview, customization, comparison, and universal export—holding zero motion token architecture.

### 0.3 Authoring-Time Presets vs. Runtime Scopes

- **Motion Presets (Authoring-Time Personality):** A pure declarative base pack (`motion.preset.json` / `https://r.satisium.com/ds/preset-{name}.json` — e.g., `apple-fluid`, `linear-crisp`, `swiss-minimal`, `tactile-consumer`) defining an application's complete physics feel at authoring time. Swapping a preset replaces `motion.generated.css`, `motion.generated.ts`, `motion.contract.json`, and optional `motion.tailwind.css` with zero edits to component JSX.
- **Motion Scopes (`data-motion-scope`):** Distinct kinetic personalities inside one repository—such as restrained, sub-200ms `app` dashboards alongside expressive `landing` pages with SSR hero entrances and scroll reveals—capable of nesting cleanly with zero hidden duration multipliers.

### 0.4 Clean Scope Boundary & Explicit Non-Goals

This specification governs timing, spring physics, directional transitions, tactile press feedback, headless overlay adapters, SSR hero entrances, viewport reveals, and vestibular accessibility. Color polarity (**Color v1.6**), typography (**UI Typography v1.9**), and layered static shape/elevation (**`surface.css` v1.3** under `@layer surface`) remain decoupled.

Explicit Non-Goals:

- Baking host-framework directives (`@utility`, `@theme`) or host layer names (`theme`, `components`, `utilities`) into core `motion.generated.css`.
- Shipping runtime physics engines, custom JS spring loops, or React provider wrappers inside runtime `node_modules` packages.
- Encoding DOM-coupled component choreography (marquees, scroll-linked parallax scenes, WebGL shaders, animated data visualizations) inside the core motion compiler.
- Using global speed multipliers (`-motion-speed: 1.5`) or runtime `calc(var(--motion-spring-*-duration) * 0.72)` expressions that corrupt ODE-solved `linear()` settle durations and desynchronize CSS from JS.
- Resetting reduced motion via `transition-duration: 0.001ms !important`, which breaks headless library unmount hooks and creates harsh visual snaps.

## 1. Failure Modes Resolved by v1.6

1. **CSS vs. JS Physics Divergence & Solver Drift (v1.6 Locked Constants):** Solves every spring's damped harmonic oscillator equation analytically in closed form across all three damping regimes ($\zeta < 1$, $\zeta = 1$, $\zeta > 1$) using locked settling, perceptual, RDP decimation, and Bézier-fit constants—guaranteeing deterministic, byte-for-byte identical CSS `linear(...)` + $T_{\text{settle}}$ and JS `{ type: "spring", stiffness, damping, mass }` tuples across CLI and browser Studio builds.
2. **CSS vs. JS Exit Timing & Reduced-Motion Drift:** Eliminates all runtime CSS `calc()` duration multiplication—emitting pre-computed perceptual tokens (`-motion-surface-exit`, `-motion-overlay-enter`, `-motion-overlay-exit`, `-motion-drawer-exit`) per scope in CSS and mirroring them 1:1 inside `TRANSITIONS_BY_SCOPE` in `motion.generated.ts`, while collapsing every timing token cleanly to `120ms` (`-motion-reduced-duration`) under `prefers-reduced-motion: reduce`.
3. **`.motion-micro` + `.motion-press` Utility Clobbering:** Places `.motion-press`'s standalone fallback transition inside zero-specificity `:where(.motion-press)` in `@layer motion.base`, while `.motion-press` (or `@utility motion-press`) declares only the disabled-guarded active scale rule. Stacking `className="motion-micro motion-press"` or `className="motion-spring-snappy motion-press"` composes cleanly with zero clobbering.
4. **Self-Contained `.motion-*` Base Rules & Clean Cascade Override Under Tailwind v4:** `motion.generated.css` **always** emits `.motion-instant`, `.motion-micro`, `.motion-press`, and `.motion-spring-*` inside `@layer motion.base` regardless of `adapters.tailwindV4`, so static `/ds/*.json` packs work out of the box for non-Tailwind consumers. When `motion.tailwind.css` is imported, Tailwind v4's `@utility motion-*` rules inside `@layer utilities` cleanly override `@layer motion.base` by CSS cascade layer order without selector conflicts.
5. **`motionPresets.surface()` `style` Prop Clobbering:** Directional preset factories accept an optional `options?: { style?: MotionStyleMap }` parameter merging user styles cleanly onto computed `transformOrigin` (`style: { transformOrigin: dir.origin, ...options?.style }`).
6. **Disabled Button Tactile Press Leakage:** Guards `.motion-press` strictly with `:active:not(:disabled, [aria-disabled="true"], [data-disabled])` so disabled controls never depress on click.
7. **Layout Thrash & Uncoupled `linear()` Durations:** Pre-coupled atomic utilities restrict transitions strictly to compositor-safe properties (`transform`, `scale`, `translate`, `opacity`, `clip-path`, plus GPU-friendly paint states) and couple every `linear()` curve permanently to its exact ODE-solved $T_{\text{settle}}$.
8. **Broken Unmount Callbacks Under `prefers-reduced-motion`:** Collapses spatial travel to `0px` and scale offsets to `1` while swapping every timing token to a calm `120ms` opacity crossfade (zero `0ms`, zero `!important`), preserving `transitionend` and Radix `animationend` hooks and matching `<MotionConfig reducedMotion="user">` 1:1.
9. **SSR Hydration Blank-Hero Trap & Nested Hero Bleed:** Enforces CSS-only `@keyframes` (`[data-motion-hero]`) for above-the-fold hero entrances so content paints immediately during SSR, and explicitly neutralizes `[data-motion-hero]` inside any nested foreign scope (`[data-motion-scope="landing"] [data-motion-scope]:not([data-motion-scope="landing"]) [data-motion-hero]`).
10. **Checker Config Parsing Fragility & Browser Purity Violations (v1.6 Fix):** Splits Host Config Loading (`fs` / `fetch` / `jiti`) from pure synchronous `compileMotion(resolvedChain)` and emits `motion.contract.json` so the identical universal `~/scripts/check-design-contract.mjs` reads scope paths, exclusive intents, and adapter state via `JSON.parse()` in `<2ms` (while gating static `surface.css` v1.3 bracket checks strictly on `surface.css` presence on disk).

## 2. Two-Phase Compiler Pipeline, Host/Core Split & Merge Precedence

To preserve **100% browser isomorphism** (zero Node `fs` or network imports inside `packages/core`) while supporting fractal `extends` chains and named presets, the pipeline is formally split into two stages:

### Stage A — Host Loader (`npx satisium build` / `packages/cli` + `packages/core` Host Loader / Browser Studio)

1. **Node Local Builds:** Executes `design-system/motion.config.ts` using bundled pure-JS **`jiti`** invoked by `npx satisium build` (`packages/cli` + `packages/core` Host Loader)—working identically across Node `22+`, CommonJS and ESM repositories, and extensionless relative imports with zero consumer `tsx` or `ts-node` dependencies.
2. **Chain Resolution:** Resolves any named `preset` (from built-in presets or fetched `motion.preset.json`) and walks local/relative `extends` file paths (`Global → Group → Sub-Group → Local`) into an ordered array of plain JavaScript objects (`ResolvedMotionChain`: `[preset?, ...ancestors, local]`).
3. **Browser Studios:** Construct the exact same `ResolvedMotionChain` plain object array in memory from fetched preset JSON + live user edits—never touching a filesystem.

### Stage B — Pure Stateless Compiler (`compileMotion(resolvedChain)`)

Accepts strictly plain objects (zero `fs`, zero `fetch`, zero React, zero side effects) and executes **6 deterministic stages**:

1. **4-Pass Deterministic Merge:** Resolves `preset` → `extends` chain → local `motion.config.ts` → `scopes` per leaf key.
2. **Canonical Spring Normalization:** Converts perceptual spring syntax (`{ visualDuration, bounce }`) into canonical `{ stiffness, damping, mass }` before ODE evaluation so CSS and JS stay mathematically identical.
3. **Closed-Form Analytical ODE Solution & Curve Fitting:** Solves each spring analytically across underdamped, critically damped, and overdamped regimes using the locked constants in Section 3.1 to derive $T_{\text{settle}}$, $T_{\text{perceptual}}$, the RDP-sampled `linear(...)` string, and the least-squares `cubic-bezier(...)` fallback.
4. **Pre-Computed Perceptual Exits & Tier 1 Validation:** Computes exact per-scope perceptual exit durations ($\text{round}(T_{\text{perceptual}} \times \text{exitRatio})$) identically for CSS custom properties and `TRANSITIONS_BY_SCOPE`; validates the 6-intent Tier 1 floor, sub-300ms functional UI perceptual ceiling (non-blocking diagnostic), `0.95`–`0.98` scale floor, and compositor-only property hygiene.
5. **Pure W3C CSS Core, Pure-Data TS & Sidecar Emission:** Applies Dead-Variable Elimination, Complete Scope Emission, self-contained `@layer motion.base` utility emission, `:where(.motion-press)` composition, opt-in overlay/view-transition/WAAPI emission, Manifest header generation, `motion.generated.ts`, and `motion.contract.json` (v1 drops `*.generated.d.ts` emission).
6. **Pluggable Adapter Execution:** Runs enabled `MotionAdapter` emitters (e.g., `tailwindV4` → `motion.tailwind.css`, or future W3C DTCG JSON / native adapters) against `ResolvedMotionIR` and returns an immutable Virtual File Map (`Record<FilePath, FileContent>`).

### Copy-Owned Runtime Artifacts (0 KB JS Default / ~1 KB Pure-Data TS, 100% Unbranded)

- `styles/motion/motion.generated.css` — At-most-20-line Manifest header + ODE `linear()` tokens + pre-computed perceptual timings + `:where(.motion-press)` fallback + self-contained `.motion-instant`, `.motion-micro`, `.motion-press`, and `.motion-spring-*` rules in `@layer motion.base` + opt-in overlay adapters + `@layer motion.safety`.
- `styles/motion/motion.generated.ts` — Pure-data `motionSprings`, `motionCurves`, `getMotionTransitions()`, `motionTransitions`, `getMotionPresets()`, `motionPresets`, `staggerDelay()`, and opt-in `motionWaapi` (zero imports).
- `styles/motion/motion.contract.json` — Compact machine-readable sidecar (`contractVersion: 1`, `specVersion: "1.6"`, `scopes`, `scopePaths`, `exclusiveIntents`, `tailwindV4Enabled`, `ignorePaths`) consumed by `~/scripts/check-design-contract.mjs`.
- `styles/motion/motion.tailwind.css` — *(Opt-in adapter only)* Tailwind v4 `@utility motion-*` rules inside `@layer utilities` (cleanly overriding `@layer motion.base` by cascade layer order when imported).
- `~/.agents/skills/motion/SKILL.md` — Static zero-duplication AI judgment & lookup rule.
- `~/scripts/check-design-contract.mjs` — Identical universal zero-dep tokenizer script shared across all sockets, wired into `verify:design:fast` and CI `verify:design`.

*(Note on Split-Target directory layout: Static `registry-item.json` items under `https://r.satisium.com/ds/{name}.json` omit `~/` for `styles/motion/*` so `shadcn` resolves relative to `src/styles/motion/*` or `styles/motion/*`—never hardcoding `~/src/`. Root tooling and AI skills use explicit `~/` targets (`~/scripts/check-design-contract.mjs`, `~/.agents/skills/motion/SKILL.md`), never shipping `~/AGENTS.md`.)*

## 3. Technical Specification: The Six-Layer Motion Contract

### 3.1 Layer 1 — Unified Closed-Form Analytical ODE Spring Physics Solver

Every spring is modeled as a damped harmonic oscillator starting at rest ($x(0) = 0, \dot{x}(0) = 0$) approaching target $x = 1$:

$$m\ddot{x} + c\dot{x} + k(x - 1) = 0$$

where $k$ is stiffness, $c$ is damping, and $m$ is mass (default `1`), with natural angular frequency $\omega_0 = \sqrt{k / m}$ and damping ratio $\zeta = \frac{c}{2\sqrt{km}}$. Authors may specify either physics coordinates (`{ stiffness, damping, mass }`) or perceptual coordinates (`{ visualDuration, bounce }`), which convert deterministically to canonical $(k, c, m)$ before solving.

Instead of Euler or Runge–Kutta step approximations that drift with timestep size, `packages/core` evaluates the **exact closed-form analytical solution** for $x(t)$ and velocity $\dot{x}(t)$ across all three damping regimes:

- **Underdamped ($\zeta < 1$):** $\omega_d = \omega_0 \sqrt{1 - \zeta^2}$, decaying sinusoidal oscillation around $x = 1$.
- **Critically Damped ($\zeta = 1$):** $x(t) = 1 - e^{-\omega_0 t}(1 + \omega_0 t)$ (fastest zero-overshoot arrival).
- **Overdamped ($\zeta > 1$):** Dual real-exponential decay with zero overshoot.

**Locked Numerical Constants (Mandatory Determinism Contract):**

| **Parameter** | **Locked Value** | **Engineering Guarantee** |
| --- | --- | --- |
| **Settling Threshold ($T_{\text{settle}}$)** | $\|x(t) - 1\| \le 0.001$ and $\|\dot{x}(t)\| \le 0.001$ | Guarantees $T_{\text{settle}}$ captures full spring rest before CSS `linear(...)` terminates. |
| **Perceptual Duration ($T_{\text{perceptual}}$)** | First timestamp where $\|x(t) - 1\| \le 0.05$ (`95%` envelope) | Drives legacy `cubic-bezier()` duration and pre-computed `exitRatio` exit timings. |
| **RDP Decimation (`linear(...)`)** | Tolerance $\varepsilon = 0.002$, hard cap **`32` control points** | Produces compact, visually indistinguishable CSS `linear(...)` curves; strictly clamped monotonic ($y \in [0, 1]$, zero overshoot) whenever $\zeta \ge 1$. |
| **`cubic-bezier()` Fallback Fit** | Deterministic least-squares fit over $[0, T_{\text{perceptual}}]$ | Clamped to $y \in [0, 1]$ whenever $\zeta \ge 1$ so non-bouncy springs never overshoot in legacy fallback engines. |

For each spring, the compiler emits four synchronized artifacts:

1. **JS Physics Tuple (`motion.generated.ts`):** `{ type: "spring", stiffness, damping, mass }` consumed directly by `motion/react` or `motion-v`.
2. **Primary CSS Spring Curve (`@supports (transition-timing-function: linear(0, 1))`):** RDP-sampled `linear(...)` curve permanently paired with its exact settled duration $T_{\text{settle}}$. *(CSS `linear()` is Baseline Widely Available across Chrome, Edge, Safari, and Firefox since December 2023.)*
3. **Fallback CSS Spring Curve (Base Declaration):** Least-squares `cubic-bezier(...)` curve permanently paired with perceptual duration $T_{\text{perceptual}}$ so legacy engines never inherit an artificially long settle tail.
4. **Pre-Computed Perceptual Exit Timing:** $\text{round}(T_{\text{perceptual}} \times \text{exitRatio})$ emitted identically as a static CSS custom property (`-motion-surface-exit`, `-motion-overlay-exit`, `-motion-drawer-exit`) and a TypeScript transition constant (`TRANSITIONS_BY_SCOPE[scope]`), guaranteeing exact CSS/JS exit parity.

### 3.2 Layer 2 — Tier 1 Mandatory 6-Intent Core Floor & Open Custom/Scoped Intents

Every Marketplace-conformant Motion Preset MUST define 6 role-named core intents, 3 core springs (`snappy`, `smooth`, `drawer`), and 2 core curves (`out`, `inOut`), obeying strict functional UI guardrails:

| **Core Intent** | **Target UI Role** | **Default Physics / Timing (apple-fluid app)** | **Ceiling & Guardrails** |
| --- | --- | --- | --- |
| **`instant`** | Tooltips (warm), hover highlights, checkbox/switch state | `90ms` enter / `65ms` exit (`out` curve) | Sub-120ms; zero bounce. |
| **`micro`** | Buttons, tabs, pills, tactile press feedback | `135ms` enter / `97ms` exit (`out` curve), `pressScale: 0.97` | Sub-180ms; press scale clamped `0.95` to `0.98`. |
| **`surface`** | Popovers, dropdowns, select menus, command palettes | `snappy` spring ($\zeta=0.78$, `160ms` perceptual / `380ms` settle), `115ms` exit (`out`), `scale: 0.96`, `distance: 6px` | Sub-240ms perceptual; scale floor `0.95` to `0.98`; directional origin required. |
| **`overlay`** | Modal backdrop scrims, alert dimmers | `210ms` enter (`smooth` $T_{\text{perceptual}}$, `out` curve — non-overshooting opacity) / `151ms` exit (`out`) | Sub-280ms perceptual; pure opacity fade; paired modal panels use `surface` or `smooth` spring. |
| **`drawer`** | Side sheets, mobile bottom drawers, slide-overs | `drawer` spring ($\zeta=1.01$, strictly zero-bounce, `240ms` perceptual / `460ms` settle), `173ms` exit (`out`) | Sub-300ms perceptual; smooth zero-bounce deceleration. |
| **`layout`** | Shared-element tabs (`layoutId`), list reorders, accordions | `snappy` spring (`stiffness: 420, damping: 32, mass: 1`) | Zero excessive overshoot; JS-driven FLIP. |
- **Deterministic Exit Asymmetry (`exitRatio`):** Exits are always faster than enters ($\text{round}(T_{\text{perceptual}} \times \text{exitRatio})$, default `0.72`) so dismissing UI feels immediately responsive without blocking the user's next click.
- **Capped Staggering (`staggerDelay`):** List entrance delays cap strictly at `maxItems` (default `6`, `Math.min(Math.max(index, 0), cap) * 0.035`) so a 40-item list never takes seconds to appear.
- **Unlimited Custom & Scope-Exclusive Intents:** Above the Tier 1 floor, authors can define arbitrary custom intents and scope-exclusive marketing choreography:
    - **`hero` (`mode: "css-ssr-keyframes"`):** Pure CSS `@keyframes` applied via `[data-motion-hero]`—never relies on JS hydration and never leaves above-the-fold content stuck at `opacity: 0`.
    - **`reveal` (`mode: "viewport-reveal"`):** Emits `motionLandingPresets.reveal` configured strictly with `viewport: { once: true, amount: "some" }` so tall sections on short mobile screens never stay permanently invisible.

### 3.3 Layer 3 — Composable Atomic CSS Utilities & Clean Tailwind Layer Override

All CSS utilities couple easing curves permanently to exact durations and restrict `transition-property` strictly to compositor-safe properties (`transform`, `scale`, `translate`, `opacity`, `clip-path`, plus GPU-friendly paint states `color`, `background-color`, `border-color`, `box-shadow`):

- **Zero-Specificity Press Composition:**
    - `motion.generated.css` always emits `:where(.motion-press)` inside `@layer motion.base` providing a default press transition (`transition-property: scale, opacity, background-color, border-color, color; transition-duration: var(--motion-micro-exit); transition-timing-function: var(--motion-curve-out);`).
    - `.motion-press` (or `@utility motion-press` in `motion.tailwind.css`) declares only the disabled-guarded active scale rule:CSS
        
        # 
        
        ```
        :active:not(:disabled, [aria-disabled="true"], [data-disabled]) {
          scale: var(--motion-press-scale);
        }
        ```
        
    - **Result:** Standalone `className="motion-press"` animates smoothly via `:where(.motion-press)`. Composed `className="motion-micro motion-press"` or `className="motion-spring-snappy motion-press"` inherits its transition properties, curve, and duration cleanly from `.motion-micro` / `.motion-spring-snappy` with zero clobbering.
- **Self-Contained Base Utilities & Clean Cascade Override:**
    - `motion.generated.css` **always** emits `.motion-instant`, `.motion-micro`, `.motion-press`, and `.motion-spring-<name>` directly inside `@layer motion.base` regardless of `adapters.tailwindV4`, keeping static `/ds/*.json` packs 100% self-contained for plain CSS, Astro, Svelte, Vue, and non-Tailwind consumers.
    - When `adapters.tailwindV4: true` and `motion.tailwind.css` is imported, `motion.tailwind.css` emits `@utility motion-instant`, `@utility motion-micro`, `@utility motion-press`, and `@utility motion-spring-<name>` inside `@layer utilities`, cleanly overriding `@layer motion.base` by CSS cascade layer order without selector conflicts while unlocking full Tailwind variant support (`hover:`, `focus-visible:`, `group-hover:`).

### 3.4 Layer 4 — Pure-Data JS Physics Module (`motion.generated.ts`) & Safe `style` Merging

`motion.generated.ts` contains zero runtime imports (safe across React Server/Client boundaries, Vue `motion-v`, or plain TypeScript) and exports:

- **`motionSprings`:** Exact `{ type: "spring", stiffness, damping, mass }` tuples for the base scope (`SPRINGS_BY_SCOPE.app`).
- **`motionCurves`:** Exact cubic-Bézier 4-tuples (`out`, `inOut`).
- **`getMotionTransitions(scope)` & default `motionTransitions`:** Per-scope enter and exit transitions matching CSS timings 1:1 (including `landing`'s `0.245s` / `0.176s` overlay timings vs. `app`'s `0.21s` / `0.151s`).
- **`getMotionPresets(scope)` & default `motionPresets`:** Ready-to-spread directional preset factories (`surface(side, options)`, `drawer(side, options)`, `overlay`, `layout`). Directional factories merge optional caller styles cleanly (`style: { transformOrigin: dir.origin, ...options?.style }`) so inline width or positioning never silently clobbers `transformOrigin`.
- **`staggerDelay(index, cap)`:** Deterministic capped stagger calculator.
- **Opt-In `waapi: true`:** When enabled, appends `motionWaapi` returning native `Element.animate(keyframes, options)` descriptors using the exact compiled CSS `linear(...)` string and $T_{\text{settle}}$—enabling zero-library vanilla JS, Svelte, or Web Component animations.
- **Runtime Target Scope (`motionRuntimeTargets`):** Locked in `packages/core/src/manifest.json` to `["motion/react", "css", "waapi"]`. GSAP helpers are intentionally deferred from `motion.generated.ts` to keep the generated module pure-data and minimal.

### 3.5 Layer 5 — Opt-In Headless Overlay, Native Popover, View-Transition & Format Adapters + Preset Conformance

Every external adapter emits **zero bytes** unless explicitly enabled in `motion.config.ts`:

- **`adapters.overlays` (`"radix"`, `"base-ui"`, `"react-aria"`, `"popover"`):**
    - **`radix`:** Binds `[data-motion-adapter="surface"][data-state="open" | "closed"]` and `[data-side="top" | "bottom" | "left" | "right"]` directional transform origins and `6px` entry offsets, using `var(--motion-spring-snappy-duration)` + `var(--motion-spring-snappy-ease)` on open and pre-computed `var(--motion-surface-exit)` + `var(--motion-curve-out)` on close; binds `[data-motion-adapter="overlay"]` backdrop fades strictly to `var(--motion-overlay-enter)` and `var(--motion-overlay-exit)`.
    - **`base-ui`:** Binds `[data-open]`, `[data-starting-style]`, `[data-ending-style]`, and `[data-side]`.
    - **`react-aria`:** Binds `[data-entering]`, `[data-exiting]`, and `[data-placement]`.
    - **`popover`:** Binds native HTML `[popover][data-motion-adapter="surface"]` using `transition-behavior: allow-discrete` and `@starting-style`, closing strictly with pre-computed `var(--motion-surface-exit)` and opening with `var(--motion-spring-snappy-duration)` + `var(--motion-spring-snappy-ease)`.
- **`viewTransitions: true`:** Emits subtle compositor-only `::view-transition-old(root)` / `::view-transition-new(root)` crossfade tokens locked to `var(--motion-overlay-enter)` / `var(--motion-overlay-exit)`.
- **Pluggable Format Adapters (`adapters` — pure functions `(ir: ResolvedMotionIR, opts) => VirtualFileMap`):** Additional output emitters (such as W3C DTCG JSON `motion.tokens.json` or native SwiftUI/Jetpack Compose spring structs) plug into `packages/core/src/motion/adapters/` without changing core ODE or CSS generation.
- **Multi-Scope Zero-Bleed Invariants:** Dead-Variable Elimination on `:root`, Complete Scope Emission per `[data-motion-scope="<name>"]`, explicit nested-scope neutralization for exclusive CSS rules (`[data-motion-hero]`), and collision-free `data-motion-*` attributes (`data-motion-scope`, `data-motion-adapter`, `data-motion-discrete`, `data-motion-hero`).
- **Preset Conformance (`motion.preset.json`):** A shareable preset is strictly pure declarative JSON (zero executable user code) declaring all 6 Tier 1 intents, 3 core springs (`snappy`, `smooth`, `drawer`), 2 core curves (`out`, `inOut`), sub-300ms functional UI perceptual ceiling, `0.95`–`0.98` scale floor, compositor-only hygiene, and `120ms` event-safe reduced motion.

### 3.6 Layer 6 — Event-Safe Vestibular Safety (`@layer motion.safety`)

Accessibility overrides live strictly inside `@layer motion.safety`, placed above `motion.base` and `components` with zero `!important`. Every spatial offset collapses to `0px`, every scale offset collapses to `1`, and every single enter and exit timing token—including pre-computed `--motion-surface-exit`, `--motion-overlay-enter`, `--motion-overlay-exit`, `--motion-drawer-exit`, and `--motion-hero-duration`—collapses directly to `var(--motion-reduced-duration)` (`120ms ease-out`). Browser `transitionend` and Radix `animationend` events continue firing reliably—preventing stuck unmount states—while matching `<MotionConfig reducedMotion="user">` 1:1 across CSS and JavaScript.

## 4. Reference Input & Compiled Outputs

### 4.1 Reference Input (`design-system/motion.config.ts` — 100% Unbranded, Pure-JS `jiti` Loaded)

TypeScript

# 

```
import type { MotionConfig } from "@satisium/design-core"; // Optional devDependency type-only import (zero runtime deps)

export default {
  preset: "apple-fluid",           // Merge order: preset -> extends -> local -> scopes
  // extends: "../org-motion.config.ts",
  target: "react",                 // "react" | "vue" | "svelte" | "astro" | "solid" | "html"
  baseScope: "app",
  exitRatio: 0.72,                 // Exits are strictly faster than enters (applied to T_perceptual)
  reducedDurationMs: 120,          // Event-safe opacity crossfade (never 0ms)
  staggerStepMs: 35,
  staggerCap: 6,
  adapters: {
    tailwindV4: true,              // Emits opt-in `motion.tailwind.css` (@utility overrides in @layer utilities)
    overlays: ["radix", "popover"],// Zero bytes emitted for unused headless libraries
    viewTransitions: false,
    waapi: false,
  },

  /* Tier 1 Core Springs & Curves */
  springs: {
    snappy: { stiffness: 420, damping: 32, mass: 1 }, // zeta = 0.781 (peak ~1.020, T_p = 160ms, T_s = 380ms)
    smooth: { stiffness: 280, damping: 30, mass: 1 }, // zeta = 0.896 (peak ~1.002, T_p = 210ms, T_s = 410ms)
    drawer: { stiffness: 320, damping: 36, mass: 1 }, // zeta = 1.006 (zero bounce, T_p = 240ms, T_s = 460ms)
  },
  curves: {
    out:   "cubic-bezier(0.22, 1, 0.36, 1)",
    inOut: "cubic-bezier(0.65, 0, 0.35, 1)",
  },

  /* Tier 1 Mandatory 6-Intent Core Floor */
  intents: {
    instant: { durationMs: 90, curve: "out" },
    micro:   { durationMs: 135, curve: "out", pressScale: 0.97 },
    surface: { spring: "snappy", scale: 0.96, distancePx: 6 },
    overlay: { spring: "smooth" },
    drawer:  { spring: "drawer" },
    layout:  { spring: "snappy" },
  },

  /* Surface Scopes (Shared Overrides + Exclusive Intents + Optional Path Guards) */
  scopes: {
    app: {
      paths: ["src/app/(app)/**", "src/components/app/**"],
    },
    landing: {
      paths: ["src/app/(marketing)/**", "src/components/landing/**"],
      springs: {
        smooth: { stiffness: 220, damping: 28, mass: 1 }, // zeta = 0.944 (T_p = 245ms, T_s = 470ms)
      },
      exclusiveIntents: {
        hero:   { durationMs: 380, curve: "out", distancePx: 14, mode: "css-ssr-keyframes" },
        reveal: { spring: "smooth", distancePx: 18, mode: "viewport-reveal" },
      },
    },
  },
} satisfies MotionConfig;
```

### 4.2 Reference Core Compiled CSS (`src/styles/motion/motion.generated.css` — Self-Contained `@layer motion.base` Utilities)

CSS

# 

```
/* ============================================================================
 * MOTION CONTRACT MANIFEST (Motion Engine v1.6 — Do Not Edit)
 * Layers:    @layer motion.base, motion.safety (Pure W3C CSS — zero host coupling)
 * Preset:    apple-fluid (exitRatio: 0.72 | reduced: 120ms | utilities: self-contained + tailwindV4)
 * CSS Utils: motion-instant, motion-micro, motion-press (composable),
 *            motion-spring-snappy, motion-spring-smooth, motion-spring-drawer
 * JS Module: src/styles/motion/motion.generated.ts (motionSprings, motionTransitions,
 *            getMotionPresets, motionPresets.surface/drawer/overlay/layout, staggerDelay)
 * Adapters:  data-motion-adapter="surface | overlay" (radix, popover)
 * Scope "landing" ONLY: data-motion-hero (CSS SSR), motionLandingPresets.reveal
 * Scopes:    data-motion-scope="app | landing"
 * Rules:     Silence is default. Use registered .motion-* utilities or motionPresets.
 *            NEVER write transition-all, layout animations (width/height/top/left),
 *            raw duration-*/ease-* utilities, magic spring tuples, or 0ms resets.
 * ============================================================================ */

@layer motion.base, motion.safety;

@layer motion.base {
  /* 1. Invariant Base Tokens, Pre-Computed Perceptual Exits & Fallback Curves */
  :root {
    --motion-reduced-duration: 120ms;
    --motion-curve-out: cubic-bezier(0.22, 1, 0.36, 1);
    --motion-curve-in-out: cubic-bezier(0.65, 0, 0.35, 1);

    --motion-instant-enter: 90ms;
    --motion-instant-exit: 65ms;
    --motion-micro-enter: 135ms;
    --motion-micro-exit: 97ms;

    /* Pre-computed perceptual exit timings (T_perceptual * exitRatio — never runtime calc on T_settle) */
    --motion-surface-exit: 115ms;
    --motion-drawer-exit: 173ms;

    --motion-distance-sm: 6px;
    --motion-distance-md: 12px;
    --motion-distance-drawer: 100%;
    --motion-scale-surface: 0.96;
    --motion-press-scale: 0.97;

    /* Least-squares perceptual cubic-bezier fallbacks (overridden below when linear() is supported) */
    --motion-spring-snappy-duration: 160ms;
    --motion-spring-snappy-ease: cubic-bezier(0.2, 0.9, 0.3, 1.02);
    --motion-spring-drawer-duration: 240ms;
    --motion-spring-drawer-ease: cubic-bezier(0.22, 1, 0.36, 1);
  }

  /* 2. Complete Scope Emission for Scope-Varying Springs & Pre-Computed Overlay Timings */
  :root,
  [data-motion-scope="app"] {
    --motion-overlay-enter: 210ms;
    --motion-overlay-exit: 151ms;
    --motion-spring-smooth-duration: 210ms;
    --motion-spring-smooth-ease: cubic-bezier(0.22, 1, 0.36, 1);
    --motion-hero-distance: initial;
    --motion-hero-duration: initial;
  }

  [data-motion-scope="landing"] {
    --motion-overlay-enter: 245ms;
    --motion-overlay-exit: 176ms;
    --motion-spring-smooth-duration: 245ms;
    --motion-spring-smooth-ease: cubic-bezier(0.2, 0.95, 0.32, 1);
    --motion-hero-distance: 14px;
    --motion-hero-duration: 380ms;
  }

  /* 3. Closed-Form ODE CSS linear() Springs Coupled Strictly With Settled Durations */
  @supports (transition-timing-function: linear(0, 1)) {
    :root {
      /* snappy: k=420, c=32, m=1 (zeta=0.781, peak=1.020, T_settle=380ms) */
      --motion-spring-snappy-duration: 380ms;
      --motion-spring-snappy-ease: linear(0, 0.013, 0.052, 0.174, 0.346, 0.531, 0.702, 0.841, 0.938, 0.996, 1.018, 1.020, 1.014, 1.007, 1.002, 1);

      /* drawer: k=320, c=36, m=1 (zeta=1.006, strictly monotonic zero bounce, T_settle=460ms) */
      --motion-spring-drawer-duration: 460ms;
      --motion-spring-drawer-ease: linear(0, 0.010, 0.041, 0.142, 0.289, 0.453, 0.612, 0.748, 0.851, 0.922, 0.964, 0.985, 0.994, 0.998, 0.999, 1);
    }

    :root,
    [data-motion-scope="app"] {
      /* app.smooth: k=280, c=30, m=1 (zeta=0.896, peak=1.002, T_settle=410ms) */
      --motion-spring-smooth-duration: 410ms;
      --motion-spring-smooth-ease: linear(0, 0.009, 0.036, 0.128, 0.265, 0.424, 0.584, 0.727, 0.840, 0.920, 0.969, 0.994, 1.002, 1.002, 1.001, 1);
    }

    [data-motion-scope="landing"] {
      /* landing.smooth: k=220, c=28, m=1 (zeta=0.944, smooth near-critical, T_settle=470ms) */
      --motion-spring-smooth-duration: 470ms;
      --motion-spring-smooth-ease: linear(0, 0.008, 0.031, 0.112, 0.238, 0.391, 0.549, 0.695, 0.815, 0.903, 0.958, 0.986, 0.997, 1.000, 1);
    }
  }

  /* 4. Self-Contained Atomic Utilities + Zero-Specificity .motion-press Fallback
   *    Always emitted in @layer motion.base so static /ds/*.json packs work without Tailwind.
   *    When motion.tailwind.css is imported, @utility motion-* in @layer utilities overrides cleanly by layer order. */
  :where(.motion-press) {
    transition-property: scale, opacity, background-color, border-color, color;
    transition-duration: var(--motion-micro-exit);
    transition-timing-function: var(--motion-curve-out);
  }

  .motion-instant {
    transition-property: color, background-color, border-color, opacity;
    transition-duration: var(--motion-instant-enter);
    transition-timing-function: var(--motion-curve-out);
  }

  .motion-micro {
    transition-property: color, background-color, border-color, opacity, transform, scale, translate;
    transition-duration: var(--motion-micro-enter);
    transition-timing-function: var(--motion-curve-out);
  }

  .motion-press:active:not(:disabled, [aria-disabled="true"], [data-disabled]) {
    scale: var(--motion-press-scale);
  }

  .motion-spring-snappy {
    transition-property: transform, scale, translate, opacity, clip-path;
    transition-duration: var(--motion-spring-snappy-duration);
    transition-timing-function: var(--motion-spring-snappy-ease);
  }

  .motion-spring-smooth {
    transition-property: transform, scale, translate, opacity, clip-path;
    transition-duration: var(--motion-spring-smooth-duration);
    transition-timing-function: var(--motion-spring-smooth-ease);
  }

  .motion-spring-drawer {
    transition-property: transform, scale, translate, opacity;
    transition-duration: var(--motion-spring-drawer-duration);
    transition-timing-function: var(--motion-spring-drawer-ease);
  }

  /* 5. Opt-In Headless Overlay Adapters (Radix UI + Native Popover — Exact Perceptual Exit Parity) */
  [data-motion-adapter="surface"][data-side="top"]    { transform-origin: bottom center; --_motion-y: var(--motion-distance-sm); --_motion-x: 0px; }
  [data-motion-adapter="surface"][data-side="bottom"] { transform-origin: top center;    --_motion-y: calc(var(--motion-distance-sm) * -1); --_motion-x: 0px; }
  [data-motion-adapter="surface"][data-side="left"]   { transform-origin: right center;  --_motion-x: var(--motion-distance-sm); --_motion-y: 0px; }
  [data-motion-adapter="surface"][data-side="right"]  { transform-origin: left center;   --_motion-x: calc(var(--motion-distance-sm) * -1); --_motion-y: 0px; }

  [data-motion-adapter="surface"][data-state="open"] {
    animation: motion-surface-in var(--motion-spring-snappy-duration) var(--motion-spring-snappy-ease) both;
  }

  [data-motion-adapter="surface"][data-state="closed"] {
    animation: motion-surface-out var(--motion-surface-exit) var(--motion-curve-out) both;
  }

  [data-motion-adapter="overlay"][data-state="open"] {
    animation: motion-fade-in var(--motion-overlay-enter) var(--motion-curve-out) both;
  }

  [data-motion-adapter="overlay"][data-state="closed"] {
    animation: motion-fade-out var(--motion-overlay-exit) var(--motion-curve-out) both;
  }

  /* Native HTML Popover Adapter */
  [popover][data-motion-adapter="surface"] {
    opacity: 0;
    scale: var(--motion-scale-surface);
    translate: 0 calc(var(--motion-distance-sm) * -1);
    transition:
      opacity var(--motion-surface-exit) var(--motion-curve-out),
      scale var(--motion-surface-exit) var(--motion-curve-out),
      translate var(--motion-surface-exit) var(--motion-curve-out),
      display var(--motion-surface-exit) allow-discrete,
      overlay var(--motion-surface-exit) allow-discrete;
  }

  [popover][data-motion-adapter="surface"]:popover-open {
    opacity: 1;
    scale: 1;
    translate: 0 0;
    transition-duration: var(--motion-spring-snappy-duration);
    transition-timing-function: var(--motion-spring-snappy-ease);
  }

  @starting-style {
    [popover][data-motion-adapter="surface"]:popover-open {
      opacity: 0;
      scale: var(--motion-scale-surface);
      translate: 0 calc(var(--motion-distance-sm) * -1);
    }
  }

  /* 6. Scope "landing" Exclusive Intent — SSR-Safe CSS-Only Hero Entry (With Nested Foreign Reset) */
  [data-motion-scope="landing"] [data-motion-hero] {
    animation: motion-hero-in var(--motion-hero-duration) var(--motion-curve-out) both;
  }

  [data-motion-scope="landing"] [data-motion-scope]:not([data-motion-scope="landing"]) [data-motion-hero] {
    animation: none;
  }

  @keyframes motion-surface-in {
    from { opacity: 0; scale: var(--motion-scale-surface); translate: var(--_motion-x, 0px) var(--_motion-y, -6px); }
    to   { opacity: 1; scale: 1; translate: 0 0; }
  }

  @keyframes motion-surface-out {
    from { opacity: 1; scale: 1; translate: 0 0; }
    to   { opacity: 0; scale: var(--motion-scale-surface); translate: var(--_motion-x, 0px) var(--_motion-y, -6px); }
  }

  @keyframes motion-fade-in  { from { opacity: 0; } to { opacity: 1; } }
  @keyframes motion-fade-out { from { opacity: 1; } to { opacity: 0; } }

  @keyframes motion-hero-in {
    from { opacity: 0; translate: 0 var(--motion-hero-distance); }
    to   { opacity: 1; translate: 0 0; }
  }

  @keyframes motion-reduced-fade {
    from { opacity: 0; }
    to   { opacity: 1; }
  }
}

/* 7. Event-Safe Vestibular Safety Layer (Zero !important — Exact 120ms Parity Across All Tokens) */
@layer motion.safety {
  @media (prefers-reduced-motion: reduce) {
    :root,
    [data-motion-scope] {
      --motion-distance-sm: 0px;
      --motion-distance-md: 0px;
      --motion-distance-drawer: 0px;
      --motion-hero-distance: 0px;
      --motion-scale-surface: 1;
      --motion-press-scale: 1;

      --motion-instant-enter: var(--motion-reduced-duration);
      --motion-instant-exit: var(--motion-reduced-duration);
      --motion-micro-enter: var(--motion-reduced-duration);
      --motion-micro-exit: var(--motion-reduced-duration);
      --motion-surface-exit: var(--motion-reduced-duration);
      --motion-overlay-enter: var(--motion-reduced-duration);
      --motion-overlay-exit: var(--motion-reduced-duration);
      --motion-drawer-exit: var(--motion-reduced-duration);
      --motion-hero-duration: var(--motion-reduced-duration);

      --motion-spring-snappy-duration: var(--motion-reduced-duration);
      --motion-spring-smooth-duration: var(--motion-reduced-duration);
      --motion-spring-drawer-duration: var(--motion-reduced-duration);

      --motion-spring-snappy-ease: ease-out;
      --motion-spring-smooth-ease: ease-out;
      --motion-spring-drawer-ease: ease-out;
    }

    [data-motion-scope="landing"] [data-motion-hero] {
      animation: motion-reduced-fade var(--motion-reduced-duration) ease-out both;
    }

    [data-motion-scope="landing"] [data-motion-scope]:not([data-motion-scope="landing"]) [data-motion-hero] {
      animation: none;
    }
  }
}
```

### 4.3 Reference Pure-Data TypeScript Physics Module (`src/styles/motion/motion.generated.ts`)

TypeScript

# 

```
/* ============================================================================
 * MOTION PHYSICS MODULE (Motion Engine v1.6 — Do Not Edit)
 * Zero Imports | Pure Data | 1:1 Per-Scope Parity With motion.generated.css
 * ============================================================================ */

export type MotionScope = "app" | "landing";
export type MotionSide = "top" | "bottom" | "left" | "right";
export type MotionStyleMap = Record<string, string | number>;

export interface MotionPresetOptions {
  style?: MotionStyleMap;
}

const SPRINGS_BY_SCOPE = {
  app: {
    snappy: { type: "spring" as const, stiffness: 420, damping: 32, mass: 1 },
    smooth: { type: "spring" as const, stiffness: 280, damping: 30, mass: 1 },
    drawer: { type: "spring" as const, stiffness: 320, damping: 36, mass: 1 },
  },
  landing: {
    snappy: { type: "spring" as const, stiffness: 420, damping: 32, mass: 1 },
    smooth: { type: "spring" as const, stiffness: 220, damping: 28, mass: 1 },
    drawer: { type: "spring" as const, stiffness: 320, damping: 36, mass: 1 },
  },
} as const;

export const motionSprings = SPRINGS_BY_SCOPE.app;

export const motionCurves = {
  out: [0.22, 1, 0.36, 1] as const,
  inOut: [0.65, 0, 0.35, 1] as const,
} as const;

const TRANSITIONS_BY_SCOPE = {
  app: {
    instant: {
      enter: { duration: 0.09, ease: motionCurves.out },
      exit: { duration: 0.065, ease: motionCurves.out },
    },
    micro: {
      enter: { duration: 0.135, ease: motionCurves.out },
      exit: { duration: 0.097, ease: motionCurves.out },
    },
    surface: {
      enter: SPRINGS_BY_SCOPE.app.snappy,
      exit: { duration: 0.115, ease: motionCurves.out },
    },
    overlay: {
      enter: { duration: 0.21, ease: motionCurves.out },
      exit: { duration: 0.151, ease: motionCurves.out },
    },
    drawer: {
      enter: SPRINGS_BY_SCOPE.app.drawer,
      exit: { duration: 0.173, ease: motionCurves.out },
    },
    layout: SPRINGS_BY_SCOPE.app.snappy,
  },
  landing: {
    instant: {
      enter: { duration: 0.09, ease: motionCurves.out },
      exit: { duration: 0.065, ease: motionCurves.out },
    },
    micro: {
      enter: { duration: 0.135, ease: motionCurves.out },
      exit: { duration: 0.097, ease: motionCurves.out },
    },
    surface: {
      enter: SPRINGS_BY_SCOPE.landing.snappy,
      exit: { duration: 0.115, ease: motionCurves.out },
    },
    overlay: {
      enter: { duration: 0.245, ease: motionCurves.out },
      exit: { duration: 0.176, ease: motionCurves.out },
    },
    drawer: {
      enter: SPRINGS_BY_SCOPE.landing.drawer,
      exit: { duration: 0.173, ease: motionCurves.out },
    },
    layout: SPRINGS_BY_SCOPE.landing.snappy,
  },
} as const;

export function getMotionTransitions(scope: MotionScope = "app"){
  return TRANSITIONS_BY_SCOPE[scope];
}

export const motionTransitions = TRANSITIONS_BY_SCOPE.app;

const SURFACE_DIRECTION: Record<MotionSide, { x: number; y: number; origin: string }> = {
  top:    { x: 0,  y: 6,  origin: "bottom center" },
  bottom: { x: 0,  y: -6, origin: "top center" },
  left:   { x: 6,  y: 0,  origin: "right center" },
  right:  { x: -6, y: 0,  origin: "left center" },
};

const DRAWER_OFFSET: Record<MotionSide, { x: string | number; y: string | number }> = {
  top:    { x: 0, y: "-100%" },
  bottom: { x: 0, y: "100%" },
  left:   { x: "-100%", y: 0 },
  right:  { x: "100%", y: 0 },
};

export function getMotionPresets(scope: MotionScope = "app"){
  const transitions = TRANSITIONS_BY_SCOPE[scope];

  return {
    surface(side: MotionSide = "bottom", options?: MotionPresetOptions) {
      const dir = SURFACE_DIRECTION[side];
      return {
        initial: { opacity: 0, scale: 0.96, x: dir.x, y: dir.y },
        animate: { opacity: 1, scale: 1, x: 0, y: 0, transition: transitions.surface.enter },
        exit: { opacity: 0, scale: 0.96, x: dir.x, y: dir.y, transition: transitions.surface.exit },
        style: { transformOrigin: dir.origin, ...options?.style },
      };
    },

    drawer(side: MotionSide = "right", options?: MotionPresetOptions) {
      const offset = DRAWER_OFFSET[side];
      return {
        initial: { x: offset.x, y: offset.y },
        animate: { x: 0, y: 0, transition: transitions.drawer.enter },
        exit: { x: offset.x, y: offset.y, transition: transitions.drawer.exit },
        ...(options?.style ? { style: options.style } : {}),
      };
    },

    overlay: {
      initial: { opacity: 0 },
      animate: { opacity: 1, transition: transitions.overlay.enter },
      exit: { opacity: 0, transition: transitions.overlay.exit },
    },

    layout: {
      transition: transitions.layout,
    },
  };
}

export const motionPresets = getMotionPresets("app");

/* Scope "landing" Exclusive JS Presets (Path-guarded via motion.contract.json) */
export const motionLandingPresets = {
  reveal: {
    initial: { opacity: 0, y: 18 },
    whileInView: { opacity: 1, y: 0, transition: SPRINGS_BY_SCOPE.landing.smooth },
    viewport: { once: true, amount: "some" as const },
  },
} as const;

export function staggerDelay(index: number, cap = 6): number{
  return Math.min(Math.max(index, 0), cap) * 0.035;
}
```

### 4.4 Machine-Readable Checker Sidecar (`src/styles/motion/motion.contract.json`)

Emitted alongside `motion.generated.css` so the identical universal `scripts/check-design-contract.mjs` reads exact scope paths, exclusive intents, and adapter flags via `JSON.parse()` in under 2ms with zero TypeScript parsing:

JSON

# 

```
{
  "contractVersion": 1,
  "socket": "motion",
  "specVersion": "1.6",
  "tailwindV4Enabled": true,
  "scopes": {
    "app": {
      "paths": ["src/app/(app)/**", "src/components/app/**"],
      "exclusiveAttributes": [],
      "exclusiveExports": []
    },
    "landing": {
      "paths": ["src/app/(marketing)/**", "src/components/landing/**"],
      "exclusiveAttributes": ["data-motion-hero"],
      "exclusiveExports": ["motionLandingPresets"]
    }
  },
  "ignorePaths": [
    "**/emails/**",
    "**/opengraph-image.*",
    "**/*.test.*",
    "design-system/**",
    "styles/motion/motion.generated.*",
    "src/styles/motion/motion.generated.*"
  ]
}
```

### 4.5 Optional Host Adapter (`src/styles/motion/motion.tailwind.css`) & Host Wiring

CSS

# 

```
/* Optional Tailwind v4 Adapter — Motion Engine v1.6 */
/* Emits @utility motion-* in @layer utilities, cleanly overriding @layer motion.base by cascade layer order */

@utility motion-instant {
  transition-property: color, background-color, border-color, opacity;
  transition-duration: var(--motion-instant-enter);
  transition-timing-function: var(--motion-curve-out);
}

@utility motion-micro {
  transition-property: color, background-color, border-color, opacity, transform, scale, translate;
  transition-duration: var(--motion-micro-enter);
  transition-timing-function: var(--motion-curve-out);
}

/* Strictly a scale modifier — composes cleanly with motion-micro or motion-spring-* */
@utility motion-press {
  &:active:not(:disabled, [aria-disabled="true"], [data-disabled]) {
    scale: var(--motion-press-scale);
  }
}

@utility motion-spring-snappy {
  transition-property: transform, scale, translate, opacity, clip-path;
  transition-duration: var(--motion-spring-snappy-duration);
  transition-timing-function: var(--motion-spring-snappy-ease);
}

@utility motion-spring-smooth {
  transition-property: transform, scale, translate, opacity, clip-path;
  transition-duration: var(--motion-spring-smooth-duration);
  transition-timing-function: var(--motion-spring-smooth-ease);
}

@utility motion-spring-drawer {
  transition-property: transform, scale, translate, opacity;
  transition-duration: var(--motion-spring-drawer-duration);
  transition-timing-function: var(--motion-spring-drawer-ease);
}
```

The **host application** wires master cascade order once on line 1 of `src/styles/globals.css` (with static `surface.css` v1.3 wrapped inside `@layer surface`):

CSS

# 

```
@layer theme, base, surface, color.base, type.base, type.role, motion.base, components, color.safety, type.safety, motion.safety, utilities;
@import "tailwindcss";
@import "./surface.css";
@import "./motion/motion.generated.css";
@import "./motion/motion.tailwind.css";
```

## 5. Deterministic AI Governance (Three-Ring Anti-Drift Loop)

### 5.1 Ring 1 — Zero-Duplication Skill Rule (`~/.agents/skills/motion/SKILL.md`)

Markdown

# 

```
---
name: motion
description: Always activate when adding transitions, hover/press interactions, popovers, drawers, modals, or scroll/hero animations.
---

Before adding or editing any motion or animation:
1. Read lines 1-20 (the Motion Contract Manifest) of `styles/motion/motion.generated.css` (or `src/styles/motion/motion.generated.css`).
2. Silence is default: do not animate static layouts, headings, or containers without functional purpose.
3. CSS first (~80% of UI): use registered atomic utilities (`motion-instant`, `motion-micro`, `motion-press`, `motion-spring-snappy`) or `data-motion-adapter="surface | overlay"` for Radix/Popover overlays. `motion-press` composes cleanly with `motion-micro` and `motion-spring-*`.
4. JS physics (interruptible gestures, unmount choreography, `layoutId`): import from `styles/motion/motion.generated.ts` (or `src/styles/motion/motion.generated.ts`: `motionPresets.surface("bottom", { style })`, `motionPresets.drawer("right")`, `motionPresets.overlay`, `getMotionPresets("landing")`, `motionSprings.snappy`, `staggerDelay`). Ensure root wraps `<MotionConfig reducedMotion="user">`.
5. Never write `transition-all`, `transition: all`, raw `duration-*` / `ease-*`, arbitrary timing brackets (`duration-[...]`), layout animations (`width`, `height`, `top`, `left`, `margin`, `padding`), inline magic spring numbers (`stiffness: 350`), or `0.001ms !important` resets.
6. Respect scope boundaries strictly: never use `data-motion-hero` or `motionLandingPresets.reveal` inside App UI (`src/app/(app)/**`, `src/components/app/**`). Above-the-fold hero entries must use CSS-only `data-motion-hero` (never JS `opacity: 0` initial state).
7. After editing UI files, run `npm run verify:design:fast` and fix every reported violation before finishing.
```

### 5.2 Ring 2 — Deferred `.d.ts` Augmentation (Dropped for v1)

**v1 drops generated `.d.ts` augmentation** (`motion.generated.d.ts` is not emitted as a v1 artifact). TypeScript safety in v1 comes from strict config types in `packages/core` and `motion.generated.ts`, with `.d.ts` attribute augmentation deferred post-v1 if needed; Ring 1 Skills (`~/.agents/skills/motion/SKILL.md`) and Ring 3 (`~/scripts/check-design-contract.mjs`) remain active.

### 5.3 Ring 3 — Sub-Second Mechanical Enforcement (`~/scripts/check-design-contract.mjs`)

Executes inside the **single identical universal zero-dependency tokenizer script** (`~/scripts/check-design-contract.mjs`) shared across every `/ds/*` registry item (`https://r.satisium.com/ds/{guard,system,color,type,motion,surface,preset-neutral,preset-editorial}.json`):

- **Dynamic Activation & Contract Version Guard:** Discovers `motion.contract.json` automatically in both `styles/motion/` and `src/styles/motion/` and parses it via `JSON.parse()` (`<2ms`), requiring `"contractVersion": 1` (exiting `2` with `npx shadcn@latest add @satisium/guard` if an older checker encounters a higher `contractVersion`). When installed standalone on an existing `shadcn` repo via `https://r.satisium.com/ds/guard.json` (`@satisium/guard`, no `motion.contract.json`), it activates core anti-drift rules (`transition-all`, layout transitions, arbitrary timing brackets, inline magic springs, and nuclear `0.001ms !important` resets) without forcing migration off standard `shadcn` components.
- **Two Execution Speeds:**
    - `npm run verify:design:fast` — Runs `node scripts/check-design-contract.mjs` in **less than 300ms** (ideal for automated post-edit AI harness hooks such as `.claude/settings.json`).
    - `npm run verify:design` — Runs `tsc --noEmit && node scripts/check-design-contract.mjs` for CI and pre-commit verification.
- **Brownfield & Prototyping Flags:** `-changed` / `-staged` (git-diff ratchet) and `-warn` (non-blocking diagnostics).
- **Motion Contract Rules Enforced:**
    - **Core Rules (Always Active):** Bans `transition: all`, layout property animations (`transition` or `@keyframes` animating `width`, `height`, `top`, `left`, `right`, `bottom`, `margin`, `padding`), nuclear `0.001ms !important` / `0s !important` reduced-motion overrides, and inline magic spring/Bézier objects (`{ type: "spring", stiffness: ... }`) outside `motion.config.ts` / `motion.generated.*`. Verifies host `@layer` ordering (`motion.safety` above `components`).
    - **Opt-In Tailwind Rules (`tailwindV4Enabled: true`):** Bans `transition-all`, raw `duration-*`, `ease-*`, `delay-*`, arbitrary timing brackets (`duration-[...]`, `ease-[...]`), arbitrary spacing brackets (`p-[...]`, `m-[...]`, `gap-[...]`), and layout transition utilities (`transition-[width]`, `transition-[height]`). *(Surface bracket checks `rounded-[...]` and `shadow-[...]` are decoupled from `motion.contract.json` and gated strictly on `styles/surface.css` or `src/styles/surface.css` presence on disk.)*
    - **Cross-Scope `paths` Guard:** Reads `scopes.<name>.paths`, `exclusiveAttributes`, and `exclusiveExports` from `motion.contract.json` and fails immediately with a **Cross-Scope Motion Violation** if `data-motion-hero` or `motionLandingPresets` appears inside a foreign scope path (`src/components/app/**`).
- **Auditable Escape Hatch (Bespoke Signature Moments):**TypeScript
    
    # 
    
    ```
    // motion-engine-ignore: interactive physics card tilt tracks pointer velocity directly
    <motion.div transition={{ type: "spring", stiffness: 180, damping: 18 }} />
    ```
    

## 6. Locked v1.6 Production Invariants

| **Dimension** | **v1.6 Production Guarantee** |
| --- | --- |
| **Unbranded Purity & Dual Delivery** | Universal public standard; 100% unbranded consumer files and zero runtime npm dependencies. Supports both **Static-Only Consumer Mode** (compiled files from `https://r.satisium.com/ds/{name}.json` with Split-Target `styles/*`, `~/scripts/*`, `~/.agents/skills/*`, zero `~/src/`, zero `~/AGENTS.md`) and **Local Authoring Mode** (`npx satisium build` via pure-JS `jiti`). `motion.generated.css` is 100% pure W3C CSS (`@layer motion.base, motion.safety;`). |
| **Host Loader / Pure Compiler Split** | Host Loader resolves `preset` + `extends` chains (pure-JS `jiti` via `npx satisium build` or Studio fetch) into plain objects; `compileMotion(resolvedChain)` is 100% synchronous, zero-`fs`, and browser-isomorphic, producing byte-for-byte identical outputs across CLI and Studio runs. |
| **Closed-Form Analytical ODE Solver** | Solves damped harmonic oscillators analytically across $\zeta < 1$, $\zeta = 1$, and $\zeta > 1$ using locked constants ($\|x(t) - 1\| \le 0.001$ & $\|\dot{x}(t)\| \le 0.001$ settle, `95%` perceptual envelope, RDP $\varepsilon = 0.002$ capped at `32` points strictly monotonic for $\zeta \ge 1$, least-squares `cubic-bezier()` fallback clamped to $y \in [0, 1]$ for $\zeta \ge 1$), producing deterministic CSS `linear(...)` + JS spring tuples. |
| **Exact Pre-Computed Perceptual Exit Parity** | Emits static pre-computed `--motion-surface-exit`, `--motion-overlay-enter`, `--motion-overlay-exit`, and `--motion-drawer-exit` tokens per scope in CSS and mirrors them 1:1 in `TRANSITIONS_BY_SCOPE`—zero runtime `calc()` on $T_{\text{settle}}$ and zero CSS/JS exit divergence. |
| **Tier 1 6-Intent Floor + Open Extensibility** | Enforces 6 role-named intents (`instant`, `micro`, `surface`, `overlay`, `drawer`, `layout`), 3 core springs, 2 core curves, sub-300ms perceptual functional ceiling, `0.95`–`0.98` scale floor, deterministic `exitRatio`, capped `staggerDelay`, and unlimited custom/scoped intents (`hero` SSR CSS-only with nested-scope reset, `reveal` viewport-safe). |
| **Composable Press & Self-Contained Base Utilities** | Zero-specificity `:where(.motion-press)` fallback plus scale-only `.motion-press` modifier lets `motion-micro motion-press` compose cleanly and guards disabled controls; `motion.generated.css` always emits `.motion-*` rules in `@layer motion.base` for non-Tailwind consumers, cleanly overridden by `@utility motion-*` in `@layer utilities` when `motion.tailwind.css` is imported. |
| **Safe JS Preset Merging & Zero-Bloat Adapters** | Directional `motionPresets.surface(side, { style })` and `drawer(side, { style })` preserve computed `transformOrigin` when merging inline styles; opt-in `radix`, `base-ui`, `react-aria`, `popover`, and `viewTransitions` adapters emit zero bytes when disabled. |
| **Event-Safe Vestibular Safety** | `@layer motion.safety` collapses spatial travel to `0px`, scale to `1`, and every enter/exit duration directly to `120ms` (`--motion-reduced-duration`, zero `!important`, zero `86.4ms` or `0ms` anomalies), matching `<MotionConfig reducedMotion="user">` 1:1. |
| **Sidecar-Backed `<300ms` Governance** | At-most-20-line Manifest Header + thin `SKILL.md` + strict config types in `packages/core` and `motion.generated.ts` (v1 drops `*.generated.d.ts`) + `motion.contract.json` (`contractVersion: 1`, `specVersion: "1.6"`) + identical universal `~/scripts/check-design-contract.mjs` (`verify:design:fast` in `<300ms`, dual-path discovery, standalone `/ds/guard.json` support, `--changed`/`--warn`, cross-scope `paths` enforcement, spacing/surface bracket guard with surface checks gated on `surface.css` presence, auditable escape hatch). |

