
# `satisium/design-system`: Phased Execution Roadmap & Delivery Plan

**Document Type:** Phased Engineering Roadmap, Milestone Sequencing & Exit-Gate Specification

**Version:** 1.0 (Final Locked Execution Plan — Companion to **Color v1.6**, **UI Typography v1.9**, **Motion v1.6**, **Surface v1.3**, **Master v1.5**, and **Platform Architecture v1.0**)

**Repository:** `satisium/design-system` *(Public, MIT License)*

**Primary Registry Origin:** `https://r.satisium.com`

**Target Audience:** Founder / Lead Design Engineer, Maintainers, AI Coding Agents

**Governance Rule:** No phase may begin until the preceding phase's **Hard Pass/Fail Exit Gate** is verified green.

---

## 0. Execution Philosophy & Four Ironclad Sequencing Rules

Design-system projects rarely fail from bad architecture; they fail from **building in the wrong order**—crafting visual Studio UIs before the compiler math is locked, refactoring live shipped apps while CSS layers are still shifting, or spinning up marketplace databases before proving a single static install.

This roadmap enforces four non-negotiable sequencing rules across every human and AI coding session, synchronized with the authoritative Satisium Organization State Ledger (`S0`–`S6` → Post-`S6`):

1. **Headless Engine & Verification Before UI (`S2`):** Zero browser Studios, zero docs sites, and zero product migrations begin until `packages/core`, `packages/checker`, `packages/presets`, `packages/registry`, and the 4-layer Playwright + `<300ms` tokenizer gate pass 100% and Stage 1 `/ds/*` ships live on `https://r.satisium.com`.
2. **Org-Wide Alignment Sequence (`S2` → `S6` → Post-`S6`):** Follow the locked org state progression strictly: **`S2`** headless engine + Stage 1 `/ds/*` static registry → **`S3`** private org brand hierarchy + `satisium-core` → **`S4`** private opt-in module vault → **`S5`** public `satisium` CLI + live `ui` → `ease` convergence → **`S6`** Org End State verification → **Post-`S6`** `apps/web` (Docs, Playground, System Composer), Specialist Studios, Stage 2 Gateway Worker, and Wave 2/3 commercialization.
3. **Split CLI Delivery (`S2` Internal → `S5` Public → Wave 2 Auth):** Build the pure-JS `jiti` Host Loader (`build` / `dev`) in **`S2`** (Phase 1), harden and publish public `satisium` (`init`, `add`, `adopt`) against real `ui.satisium.com` (`49` primitives / `127` registry items) and `ease.satisium.com` in **`S5`** (Phase 5)—never in a vacuum—and add `login` / `logout` (`/pro/verify`) in Post-`S6` Wave 2.
4. **Static Registry → Stateless Edge → Zero-Card Pro KV/D1 → Marketplace R2:** Ship public installs and MIT presets (`preset-neutral`, `preset-editorial`) via Gear 1 static `/ds/*` JSON in **`S2`** (`₹0`), power Studio custom shares via a stateless `/s/<hash>.json` Worker in Post-`S6` Phase 6A (`₹0`, zero DB), launch Wave 2 Pro at **₹0 / zero credit card on Private Cloudflare KV / D1** (migrating to Private R2 post-revenue; zero Pro JSONs in `public/` assets; `pro-preview.satisium.com` minified iframes) in Phase 6B, and introduce Marketplace D1 + R2 + Publish Gate + Hub inside `apps/web` in Phase 6C.

---

## 1. End-to-End Execution Flow & Org State Alignment (`S1` → `S6` → Post-`S6`)

```mermaid
flowchart LR
  P0["<b>S1 / Phase 0</b><br/>Docs 01..06 Sync,<br/>CI &amp; Ontology v2"]
  P1["<b>S2 / Phase 1</b><br/>Headless Engine<br/><i>packages/core +<br/>jiti Host Loader</i>"]
  P2["<b>S2 / Phase 2</b><br/>Checker, Presets &amp;<br/>Stage 1 /ds/* Registry<br/><i>https://r.satisium.com</i>"]
  P3{"<b>S2 / Phase 3 GATE</b><br/>4-Layer QA<br/><i>Vitest • 3-Browser<br/>&lt;300ms • AI Test</i>"}
  S34["<b>S3–S4</b><br/>brand/ + sat-core<br/>+ sat-modules"]
  P5["<b>S5 / Phase 5</b><br/>Public satisium CLI<br/><i>ui (49/127) → ease</i>"]
  S6["<b>S6 GATE</b><br/>Org End State<br/>Sign-Off"]
  P4["<b>Post-S6 / Phase 4</b><br/>apps/web<br/><i>Docs + Playground +<br/>System Composer</i>"]
  P6A["<b>Post-S6 / Phase 6A</b><br/>Specialist Studios +<br/>Stage 2 Gateway<br/><i>/s/&lt;hash&gt;.json</i>"]
  P6B["<b>Post-S6 / Phase 6B</b><br/>Wave 2 Pro<br/><i>KV/D1 (₹0) → R2 +<br/>/pro/verify + Preview</i>"]
  P6C["<b>Post-S6 / Phase 6C</b><br/>Wave 3 Market<br/><i>D1 + R2 + Publish Gate<br/>+ Hub in apps/web</i>"]

  P0 --> P1 --> P2 --> P3
  P3 -->|"pass"| S34 --> P5 --> S6
  S6 -->|"freeze"| P4 --> P6A --> P6B --> P6C

  classDef prep fill:#1e293b,stroke:#94a3b8,stroke-width:1.5px,color:#f8fafc
  classDef build fill:#111827,stroke:#60a5fa,stroke-width:1.5px,color:#f8fafc
  classDef gate fill:#172554,stroke:#f59e0b,stroke-width:2px,color:#fef3c7
  classDef prove fill:#261a12,stroke:#fb923c,stroke-width:1.5px,color:#f8fafc
  classDef scale fill:#0f241f,stroke:#34d399,stroke-width:1.5px,color:#f8fafc

  class P0 prep
  class P1,P2,S34 build
  class P3,S6 gate
  class P5,P4 prove
  class P6A,P6B,P6C scale

```

---

## 2. Phase-by-Phase Execution Plan

### Phase 0 (`State S1`) — GitHub Org Audit, Repo Bootstrap & Spec Lock

**Objective:** Confirm the `@satisium` GitHub organization layout is clean and establish `satisium/design-system` with aligned specs (`docs/01..06`), PR CI, and branch protection before writing compiler code.

**Deliverables:**

1. Audit `@satisium` GitHub org repos, domain bindings (`https://r.satisium.com`, `ui.satisium.com`, `ease.satisium.com`, `assets.satisium.com`), and multi-archetype `.github` workflows (`v1.4.0` / `@v1`).
2. Establish public MIT repository `satisium/design-system` with `pnpm` workspace scaffolding and commit/align all 6 specifications (`docs/01-color-spec.md` through `docs/06-execution-roadmap.md`).
3. Register `satisium/design-system` and `https://r.satisium.com` in the private org governance ledger and record the architecture decision.
4. Wire `.github/workflows/ci.yml` (`ci.yml@v1`) and enforce squash-only merge + `protect-main` ruleset (`ci / Verify` + `ci / Conventional PR Title`). *(Gear 1 Pages `deploy-registry.yml` and `packages/*` activate in `S2`.)*

**Explicit Out-of-Scope:** Scaffolding `packages/*` or `apps/*`, writing compiler math, touching `ui`, `ease`, `satisium-core`, or the private module vault.

**Hard Pass/Fail Exit Gate:**

* Private org governance verification gates are green.
* `satisium/design-system` PR CI (`ci / Verify` + `ci / Conventional PR Title`) is green on aligned `docs/01..06` and `protect-main` is active.

---

### Phase 1 (`State S2`) — Headless Pure-TS Engine (`packages/core` + Internal `jiti` Host Loader)

**Objective:** Implement all four web-platform socket compilers and the internal `jiti` Host Loader (`packages/cli` `build`/`dev`) with 100% browser isomorphism and zero UI coupling.

**Deliverables:**

1. **Shared Foundation (`packages/core/src/shared/`):**
* Canonical TypeScript config schemas (`ColorConfig`, `TypeConfig`, `MotionConfig`, `SurfaceConfig`), `VirtualFileMap` (`Record<FilePath, FileContent>`), and the strict 4-pass deterministic merge engine (`preset` → `extends` → local → `scopes`).
* Every emitted `*.contract.json` sidecar embeds `"contractVersion": 1` alongside `"socket"` and `"specVersion"`.
* Shared pure-JSON preset conformance validator (`validate-preset.ts`) reused later by CI, Studios, and Marketplace Publish Gate.


2. **Color v1.6 Compiler (`packages/core/src/color/`):**
* Generalized `1..N` runtime `modes` registry (`scheme`, `default`, `extendsMode` cycle check, `invertTo`, `prefersColorScheme`) + native `next-themes` (`class` / `data-theme`) interop.
* Three authoring gears (OKLCH seed helpers, cycle-checked semantic aliases, unconditional manual `oklch()` overrides) + non-blocking WCAG 2.2, APCA ($L^c$), and sRGB/P3 gamut diagnostics.
* Pluggable `standards/` (`shadcn`, `minimal`, `none`, custom contract objects) and `adapters/` (`tailwind-v4.ts` with configurable `lockPalette` and `allowBlackWhiteScrims`).
* Safe `scopeMode: "selectors"` default (5-tier specificity ladder emitting root `.M, [data-theme="M"]` before `[data-color-mode="M"]` across Tiers 3–5 and `@layer color.safety`, `color-scheme` on every block, Dead-Variable Elimination, Complete Scope Emission, sibling `initial` resets, full polarity & inversion parity) + opt-in `scopeMode: "scope"`.
* Per-cell deterministic hue-preserving `@layer color.safety` binary lightness search (`>= 7.0:1` muted ink, `>= 3.0:1` borders, deduplicated static `oklch()` literals, zero `var()` cycles).
* Emits `styles/color/color.generated.css` (<=20-line neutral Manifest), `styles/color/color.contract.json` (`contractVersion: 1`), and opt-in `styles/color/color.tailwind.css` (v1 drops `*.generated.d.ts`).


3. **UI Typography v1.9 Compiler (`packages/core/src/type/`):**
* Pure-TS SFNT table parser (`head`, `hhea`, `OS/2`) accepting `fontBuffers` + injectable `decompressWoff2` to emit single-baseline calibrated fallback `@font-face` rules (`Arial`, `Times New Roman`, `Courier New`) + `type.preload.json`, alongside `hostVar` (`next/font/google`) and external stylesheet stacks.
* Lean Tier 1 UI tag floor (`h1`–`h6`, `p`, `small`, `code`, form controls—zero prose tags), 7-role Compact App Micro-Scale, 16-property atomic role resets, zoom-safe `svi`/`cqi` clamps + WCAG 1.4.4 audit, and progressive `text-box-trim`.
* Safe `scopeMode: "selectors"` `.typeset` quarantine across both `type.base` and `type.safety`, real `(0,1,1)` `[data-type-resume]` restoration, generalized N-scope `revert-layer` isolation, coarse-pointer `16px` guard, native `:lang(...)` unitless leading floor, and `.truncate` / `line-clamp-*` descender guards.
* Emits `styles/type/type.generated.css`, `styles/type/type.preload.json`, `styles/type/type.contract.json` (`contractVersion: 1`), and opt-in `styles/type/type.tailwind.css` (v1 drops `*.generated.d.ts`).


4. **Motion v1.6 Compiler (`packages/core/src/motion/`):**
* Closed-form analytical ODE solver across $\zeta < 1$, $\zeta = 1$, and $\zeta > 1$ with locked constants ($|x(t)-1| \le 0.001$ & $|\dot{x}(t)| \le 0.001$ settle, `95%` perceptual envelope, RDP $\varepsilon = 0.002$ capped at `32` points strictly monotonic for $\zeta \ge 1$, least-squares `cubic-bezier()` fallback clamped to $y \in [0, 1]$ for $\zeta \ge 1$).
* Pre-computed perceptual exit tokens (`--motion-surface-exit`, `--motion-overlay-enter/exit`, `--motion-drawer-exit`) mirrored 1:1 in `TRANSITIONS_BY_SCOPE`, composable `:where(.motion-press)` + disabled-guarded `.motion-press`, always emitting self-contained `.motion-*` rules inside `@layer motion.base` in `motion.generated.css` (cleanly overridden by `@utility motion-*` in `@layer utilities` when `motion.tailwind.css` is imported), safe `{ style }` preset merging, opt-in overlay/popover/view-transition/WAAPI adapters, and `120ms` event-safe `@layer motion.safety`.
* Emits `styles/motion/motion.generated.css`, zero-import `styles/motion/motion.generated.ts`, `styles/motion/motion.contract.json` (`contractVersion: 1`, without `enforceSpacingSurfaceBrackets`), and opt-in `styles/motion/motion.tailwind.css` (v1 drops `*.generated.d.ts`).


5. **Surface v1.3 (`compileSurface`) & Internal `jiti` Host Loader (`packages/core/src/surface/` + `packages/cli`):**
* `compileSurface` / `surface.config.ts` strictly as a **thin static template generator** (`--radius` anchor only, zero AST/token compiler) emitting `styles/surface.css` v1.3 (`@layer surface`, cycle-free `--surface-radius-*` / `--surface-shadow-*`, `light-dark()` + `@supports not` 4-pass fallback).
* Host Loader in `packages/cli` executing `.config.ts` via bundled pure-JS **`jiti`** (working identically across Node `22+` CJS and ESM repos and extensionless relative imports), resolving `preset` + local `extends` chains + `https://` static JSON remote `extends` (forbidding remote `.ts`/`.js`) + `.woff2` buffers + `zlib.brotliDecompressSync`, and implementing atomic `build` (including `--check`) / `dev` (write temp → rename).



**Explicit Out-of-Scope:** Public `npx satisium init` / `adopt` codemod, Studio UI, Marketplace workers.

**Hard Pass/Fail Exit Gate:**

* `esbuild packages/core/src/index.ts --platform=browser --bundle` succeeds with **zero** Node polyfills and **zero** React/DOM dependencies.
* Running `compileColor`, `compileType`, and `compileMotion` twice on identical resolved chains produces byte-for-byte identical `VirtualFileMap` hashes.
* Zero `@theme`, `@utility`, Tailwind directives, host layer names, or Satisium brand strings appear inside any core `*.generated.css` or `surface.css`.

---

### Phase 2 (`State S2`) — Universal Governance, MIT Presets & Stage 1 `/ds/*` Static Registry (`packages/{checker,presets,registry}`)

**Objective:** Ship the universal `<300ms` zero-dependency AI anti-drift harness, 2 MIT reference presets, and live Stage 1 static `/ds/*` JSON distribution on `https://r.satisium.com`.

**Deliverables:**

1. **Universal Tokenizer Checker (`packages/checker/`):**
* Single-pass zero-dependency lexer (`lexer.ts`) skipping JS/CSS comments, inline SVG attributes (`fill="#000"`), WebGL/GLSL shaders, Canvas 2D color arguments, and non-class strings.
* Builds **one identical universal `~/scripts/check-design-contract.mjs`** supporting:
* Sidecar mode: dual-path auto-discovery of `*.contract.json` in both `styles/{color,type,motion}/` and `src/styles/{color,type,motion}/` (`<2ms` `JSON.parse`), validating `"contractVersion": 1` (exiting `2` with `npx shadcn@latest add @satisium/guard` on mismatch), gating Tailwind checks on `tailwindV4Enabled && tailwindCssExistsOnDisk`, and gating Surface bracket checks (`rounded-[...]`, `shadow-[...]`) strictly on `styles/surface.css` or `src/styles/surface.css` presence on disk.
* Standalone `/ds/guard.json` mode: auto-detects standard `shadcn` repos (no `*.contract.json`) to block raw color literals, unregistered palettes, `dark:*` color overrides, arbitrary spacing/type/surface brackets, `transition-all`, and inline magic springs without CSS migration.
* `--changed`, `--staged`, `--warn`, built-in `ignorePaths`, and auditable `// *-engine-ignore:` escape hatches.


* 5 collision-free, 100% unbranded skills (`~/.agents/skills/{design-contract,color,typography,motion,ui-port}/SKILL.md`) — **never shipping `~/AGENTS.md`**.


2. **MIT Reference Presets (`packages/presets/`):**
* **`preset-neutral`** (clean monochrome default with 4 modes `light`/`sepia`/`dark`/`dim`, `app` + `landing` scopes, `standard: "shadcn"`).
* **`preset-editorial`** (contrasting warm serif/accent pack proving 0-JSX hot-swap across every layer).
* Both compiled via `packages/cli` (`build`) from real `*.config.ts` sources and shipped with `hostVar` / system fonts (zero inlined `.woff2` binaries).


3. **Stage 1 Static `shadcn` Registry (`packages/registry/` → `dist/ds/`):**
* Serializes Virtual File Maps into Split-Target `registry:file` payloads (`~/` for `~/scripts/check-design-contract.mjs` & `~/.agents/skills/*/SKILL.md`; omitted `~/` for `styles/*`; never hardcoding `~/src/` or shipping `~/AGENTS.md`) with `"dependencies": []`:
* `/ds/registry.json` (content-free `@satisium` namespace index — zero `content` fields)
* `/ds/guard.json` (10-second standalone `shadcn` AI anti-drift wedge)
* `/ds/system.json` (Full default 4-layer stack + governance)
* `/ds/color.json`, `/ds/type.json`, `/ds/motion.json`, `/ds/surface.json` (standalone sockets—each shipping `~/scripts/check-design-contract.mjs`)
* `/ds/preset-neutral.json`, `/ds/preset-editorial.json` (strictly styles-only preset swap isolation—zero scripts, skills, or `*.config.ts`)


* Runs `shadcn registry validate` in CI and deploys `dist/` (`_headers`, `robots.txt`, `_redirects`) to Gear 1 Cloudflare Pages (`https://r.satisium.com`).



**Explicit Out-of-Scope:** Stateless `/s/*` Gateway Worker, D1/R2 storage, Studio UI, commercial `/pro/*` routes.

**Hard Pass/Fail Exit Gate:**

* `shadcn registry validate` passes with 0 errors across every emitted JSON item.
* `npx shadcn@latest add https://r.satisium.com/ds/guard.json`, `https://r.satisium.com/ds/color.json`, and `https://r.satisium.com/ds/system.json` install cleanly into both `src/` and root-layout Next.js fixtures with 0 runtime dependencies added to `package.json`.
* Installing `/ds/color.json` followed by `/ds/type.json` preserves both contracts without overwriting Color verification rules.

---

### Phase 3 (`State S2`) — 4-Layer Pre-App Verification Gate (`fixtures/`)

**Objective:** Prove mathematically and empirically in real browsers that there is zero lag, zero jitter, zero cascade conflict, zero race condition, and zero AI drift before downstream org states (`S3`–`S6`) or UI apps adopt the engine.

**Deliverables (4 Automated Verification Suites inside `fixtures/`):**

1. **Layer 1 — Vitest Unit, Math & Determinism Suite:**
* Verifies 4-pass merge + `extendsMode` cycle errors, OKLCH / WCAG 2.2 / APCA / P3 math, per-cell binary high-contrast `>= 7.0:1` & `>= 3.0:1` bounds, SFNT single-baseline metric math, WCAG 1.4.4 fluid ratios, closed-form analytical ODE settling/perceptual/RDP/Bézier parity ($\zeta < 1$, $\zeta = 1$, $\zeta > 1$), CJS + ESM `jiti` Host Loader loading, `build --check` drift exit `2`, and browser-bundle purity.


2. **Layer 2 — Playwright Cross-Browser Computed-Style Suite (Chromium, WebKit & Firefox):**
* Runs against both `fixtures/nextjs-tw4` (with `next-themes`, `motion/react`, `.typeset`, and SSR pre-hydration flash check) and `fixtures/plain-html` (0 Tailwind, 0 React):
* 1-mode config emits 0 unused mode selectors; `1..N` modes (`light`, `sepia`, `dim`, `dark`) switch cleanly across `app` & `landing` scopes; `<html class="dark"><section data-color-mode="light"><div data-color-scope="landing">` and `<div data-color-mode="invert">` resolve to `light` / `dark` cleanly under `scopeMode: "selectors"`; every block computes correct `color-scheme`; `surface.css` `light-dark()` specular rims track every custom mode and nested inversion; `@layer color.safety` boosts contrast statically without hue clashing or cycles.
* UI Typography floor excludes `ul`/`ol`/`li`/`pre`/`blockquote`; `.typeset` + `lang="ja"` preserves prose leading; `[data-type-resume]` restores UI tags cleanly over `.typeset`; N-scope exclusive roles revert via `revert-layer`; nested `<span lang="en">` inside `<html lang="ja">` keeps English transform; `.truncate` & `line-clamp-*` disable `text-box-trim`; coarse-pointer inputs compute `>= 16px`.
* Self-contained `.motion-*` classes in `@layer motion.base` work with zero Tailwind (`plain-html`), and cleanly defer to `@utility motion-*` in `@layer utilities` when `motion.tailwind.css` is imported; `.motion-micro.motion-press` composes cleanly and blocks disabled clicks; pre-computed exits match `TRANSITIONS_BY_SCOPE` 1:1; rapid open/close/interrupt toggle cycles under both normal and `prefers-reduced-motion: reduce` (`120ms`) never stall unmount callbacks; nested foreign scopes neutralize `[data-motion-hero]`.




3. **Layer 3 — Noisy Corpus & Sub-300ms Tokenizer Benchmark (`fixtures/corpus-noisy/`):**
* Runs `~/scripts/check-design-contract.mjs` across 300 realistic TSX/CSS/Vue/Astro files containing SVGs (`fill="#000"`), comments, `emails/`, `opengraph-image.tsx`, and 40 planted violations across all 5 layers.


4. **Layer 4 — Preset Hot-Swap & Live Autonomous AI Drift Test:**
* Hot-swaps `preset-neutral` ↔ `preset-editorial` via registry install with **0 JSX edits** and verifies visual/computed change across all layers.
* Prompts an AI coding agent to build 3 realistic UI screens (dense SaaS dashboard panel, landing hero + CTA, and `.typeset` article with embedded `[data-type-resume]` inverted widget) using only Manifest Headers, `~/.agents/skills/*/SKILL.md`, and the post-edit `verify:design:fast` hook.



**Hard Pass/Fail Exit Gate (Master Release Lock):**

* 100% Vitest pass rate + 100% Playwright pass rate across **Chromium, WebKit, and Firefox**.
* Tokenizer achieves **0 false positives**, **100% catch rate** on planted violations, and runs in **`<300ms`** across 300 files.
* Preset hot-swap succeeds with **0 JSX diffs**, and autonomous AI screen generation finishes at **0 `verify:design` violations**.
* **Milestone Unlocked (`S2` Exit):** Publish Stage 1 static registry live to `https://r.satisium.com/ds/*` (public `/ds/guard.json` and `/ds/system.json` ready for external `shadcn` adoption).

---

### `States S3–S4` — Private Org Brand Hierarchy, `satisium-core` & Private Module Vault

**Objective:** Author Satisium Org's own 3-tier brand configs (`Org Base → Group Extensions → Repo Extensions`) in the private org brand repository, compile detached outputs via `design-system`'s `jiti` Host Loader (`build --check`), and align `satisium-core` (`S3`) followed by the private opt-in module vault (`S4`) onto clean detached contracts with zero coupling to `packages/core` internals.

---

### Phase 5 (`State S5`) — Public Thin CLI (`init` + `add` + `adopt`) & Live Ecosystem Convergence (`ui` → `ease`)

**Objective:** Finalize and publish the public `satisium` CLI (`init`, `add`, `build`, `dev`, `adopt`) via OIDC Trusted Publishing, and upgrade `ui.satisium.com` (`49` primitives / `127` registry items) first and `ease.satisium.com` second onto **Satisium Org's detached compiled output**.

**Deliverables:**

1. **Finalize & Publish Public `packages/cli` (`npx satisium`):**
* `npx satisium init [preset]`: Composes `/ds/guard.json` + `/ds/preset-<name>.json`, auto-detects `src/` vs. root and host stack (Next.js, Vite, Astro, SvelteKit, plain HTML), omits `*.tailwind.css` when Tailwind is absent, safely prepends line-1 `@layer` order to `globals.css`, adds `package.json` scripts, appends sentinel-bounded `AGENTS.md` pointer, and optionally writes `.claude/settings.json`.
* `npx satisium add <item...>`: Framework-agnostic `registry:file` / `registry:item` installer for non-`shadcn` stacks (redirecting `registry:ui` / `registry:block` inputs to `npx shadcn@latest add ...`).
* `npx satisium adopt <path>`: Deterministic AST/token codemod rewriting pasted `shadcn/ui`, Base UI, Magic UI, Origin UI, and Aceternity UI primitives (raw grays → semantic tokens, heading utilities → bare tags or Compact App Micro-Scale roles, `transition-all` → `motion-micro motion-press`, Radix `animate-in` → `data-motion-adapter="surface"`).
* Publish thin `satisium` CLI (`< 2 MB` unpacked, zero native binaries) to npm strictly via GitHub Actions OIDC Trusted Publishing (`--provenance`).


2. **Live Upgrade #1 — `ui.satisium.com` (`49` primitives / `127` registry items):**
* Install Satisium Org's detached compiled output + `--changed` git-diff ratchet, run `npx satisium adopt` + `~/.agents/skills/ui-port/SKILL.md` across all `49` primitives (`127` registry items), harden every codemod edge case discovered, and verify 0 visual regressions and 0 `verify:design` violations.


3. **Live Upgrade #2 — `ease.satisium.com`:**
* Apply the proven migration playbook to align `ease`'s UI shell cleanly onto Satisium Org's detached compiled output while keeping `ease` strictly scoped as a standalone curve workbench (zero motion token architecture inside `ease`).



**Hard Pass/Fail Exit Gate:**

* All `49` primitives / `127` registry items in `ui.satisium.com` pass `verify:design` with 0 violations and 0 visual regressions.
* `ease.satisium.com` passes `verify:design` with zero curve-tool regressions.
* `npx satisium init` succeeds cleanly on both `src/` and root-layout Next.js fixtures, Vite + Tailwind, and a plain HTML/CSS project with 0 runtime dependencies added.

---

### `State S6` — Org End State Verification & Sign-Off

**Objective:** Run full org-wide scorecard, `verify:design`, and registry conformance audits across all 8 Satisium repositories and freeze the `S0`–`S6` migration ledger before unlocking Post-`S6` web apps, Studios, Gateway Worker, and Wave 2/3 monetization.

---

### Post-`S6` Phase 4 — `apps/web` Flagship Surface (Docs, Playground & Initial System Composer)

**Objective:** Build **`apps/web`** inside `satisium/design-system` (Docs + Live Interactive Playground + initial **System Composer** combining Color, Type, Motion & Surface) wearing both **Hat 1** (Satisium Org detached output) and **Hat 2** (isolated `@satisium/design-core` live preview).

**Deliverables:**

1. **Two-Hat Isolation Architecture inside `apps/web`:**
* **Hat 1 (App Shell):** Style `apps/web`'s host shell, navigation, and `.typeset` docs strictly via **Satisium Org's detached compiled output** (compiled from the private org brand hierarchy and installed as self-contained `styles/*` files with zero tie back to `packages/core`).
* **Hat 2 (Interactive Preview Canvas):** Isolate `@satisium/design-core` inside dedicated preview subtrees (`data-color-scope`, `data-type-scope`, `data-motion-scope`) to compile and preview user and System Composer configs live at 120fps without bleeding into the Hat 1 app shell.
2. **Core Surfaces in `apps/web`:** Interactive documentation articles (`.typeset` + `[data-type-resume]` embedded widgets), `1..N` `next-themes` switcher, live playground, and initial 4-layer **System Composer** exporting detached files.
3. **AI Anti-Drift Loop & DX Hardening:** Wire `.claude/settings.json` post-edit `verify:design:fast` hook, validate SSR pre-hydration theme switching, and backport any config/Manifest/checker ergonomic fixes into `packages/*` with regression tests.

**Explicit Out-of-Scope:** Launching Specialist Studios, Wave 2 `/pro/*` billing, building Marketplace D1/R2 storage.

**Hard Pass/Fail Exit Gate:**

* `apps/web` ships live on Gear 1 Cloudflare Pages with `verify:design` green in CI, 0 Hat 2 preview styles leaking into the Hat 1 shell, 0 hydration/theme-flash regressions, and clean Lighthouse/CLS scores.

---

### Post-`S6` Phase 6 — Specialist Studios, Wave 2 Pro Storefront & Wave 3 Marketplace Hub

**Objective:** Scale from an engine, static registry, and `apps/web` composer into independent Specialist Studios, a zero-card commercial Pro storefront, and a multi-creator Marketplace Hub inside `apps/web`—without ever rewriting the declarative `*.preset.json` schema or bloating `packages/core`.

#### Phase 6A — Specialist Studios (`color`, `type`, `motion`) + Stage 2 Federated Gateway (`/s/<hash>.json`, `₹0`, Zero DB)

* Launch independent client-side **Specialist Studios** (`color.satisium.com`, `typeset.satisium.com`, `motion.satisium.com`) as separate product repos enforcing the **Two-Hat Isolation Rule**: Hat 1 styled by Satisium Org's detached compiled output, and Hat 2 importing `@satisium/design-core` directly inside an isolated preview canvas (zero copy drift) for 120fps audits across `1..N` modes, scopes, WCAG/APCA/P3, `.typeset`, and ODE spring curves.
* Deploy **Stage 2 Gear 2 Gateway Worker (`r-gateway` on `https://r.satisium.com`)** routing `/ds/*` → `r-ds-origin.pages.dev`, `/ui/*` → `ui.satisium.com/r/*`, and DoS-bounded **`/s/<hash>.json`** (`8 KB` URL / `64 KB` decompressed cap) decoding compressed Studio and `apps/web` System Composer URL hashes via bundled `packages/core` in `<5ms`—serving `immutable` edge-cached `registry-item.json` snapshots at `₹0` with zero database rows.
* **Exit Gate:** Editing any parameter in a Specialist Studio or `apps/web` System Composer and running the generated `npx shadcn@latest add https://r.satisium.com/s/<hash>.json` command installs a detached, unbranded, `verify:design`-green contract in `<5s`.

#### Phase 6B — Wave 2 First-Party Pro Storefront (`/pro/*`, ₹0 / Zero-Card KV/D1 → Private R2)

* Create a **private** commercial Pro catalog repository (isolated from public MIT `satisium/design-system`) holding curated commercial 4-layer Full System Packs and UI Pro blocks.
* **Zero-Card Launch Storage & Strict Zero-Leak Law:** Launch at **₹0 / zero credit card on Private Cloudflare KV / D1** before migrating raw blob storage to **Private Cloudflare R2** post-revenue. Proprietary Pro JSON payloads are **strictly banned** from static `public/` assets behind Pages or Workers.
* **Endpoints, CLI Login & Minified Previews:**
  * `GET /pro/registry.json` serves public metadata-only catalog entries (zero `content`).
  * `GET /pro/verify` validates `Authorization: Bearer ${SATISIUM_LICENSE_KEY}` for `npx satisium login` (`200` active, `401` missing/invalid, `403` revoked).
  * `GET /pro/{name}.json` enforces auth-first Bearer validation (`Cache-Control: private, no-store`, `Vary: Authorization`) and streams from Private KV/D1 (later Private R2).
  * **`pro-preview.satisium.com`** deploys compiled, minified-only preview bundles (`productionBrowserSourceMaps: false`, zero raw `.tsx` or `public/r/*.json`) embedded via sandboxed `<iframe>`.
* **Exit Gate:** Valid Bearer key passes `/pro/verify` and installs `@satisium-pro/<pack>` cleanly with 0 JSX edits; invalid/missing key returns `401` (revoked returns `403`); zero Pro JSONs exist in any public `public/` folder.

#### Phase 6C — Wave 3 Open Creator Marketplace (`/m/*` + Hub in `apps/web`)

* Provision **Cloudflare D1 / Postgres** (catalog metadata, atomic 4-socket pack manifests, search, creator profiles, semver history, licenses) + **Private Cloudflare R2** (immutable compiled `slug@1.0.0.json` artifacts).
* Deploy the **Publish Gate Worker** accepting strictly schema-validated pure declarative JSON (zero arbitrary creator JS/TS/CSS), running `packages/core` conformance checks automatically, minting machine-verified badges (`shadcn-ready`, `4 Modes`, `WCAG AAA`, `0 KB JS`, `Reduced-Motion Safe`), writing immutable artifacts to R2, and indexing metadata in D1.
* Launch the **Marketplace Hub inside `apps/web`** (search, live Hat 2 interactive sandboxes, one-click **Open in System Composer / Specialist Studio → Remix → Publish**, and creator payout integration).
* **Exit Gate:** Malicious or non-conformant submissions (raw CSS/JS, broken contrast, cyclic aliases, illegal commercial `.woff2` payloads) are rejected automatically by the Publish Gate; public `/m/*` downloads serve edge-cached R2 artifacts at `<15ms` with zero runtime compile CPU.

---

## 3. Feature Arrival Matrix (Aligned to `S1`–`S6` → Post-`S6`)

| Capability | `S1` (P0) | `S2` (P1–P3) | `S3`–`S4` | `S5` (P5) | `S6` | Post-`S6` (P4) | Post-`S6` (6A) | Post-`S6` (6B) | Post-`S6` (6C) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **Pure-TS Compilers (`packages/core`)** | — | **Ship** | Used | Refined | Verified | Imported | Imported | Imported | Imported |
| **Internal `jiti` Build Runner (`packages/cli` `build`/`dev`)** | — | **Ship** | Used | Published | Verified | — | — | — | — |
| **Universal `<300ms` Checker & `/ds/guard.json`** | — | **Ship** | Used | Used | Verified | Used | — | — | — |
| **Stage 1 Static `/ds/*` Registry (`preset-neutral`, `preset-editorial`)** | Domain | **Ship** | Used | Used | Verified | Used | Gateway | — | — |
| **4-Layer Playwright & Live AI Drift Gate** | — | **Pass** | — | CI Guard | Verified | — | — | — | — |
| **Private Org Brand Hierarchy + `satisium-core` + Private Module Vault** | — | — | **Ship** | — | Verified | — | — | — | — |
| **Public Thin CLI (`npx satisium init`/`add`/`adopt`) + `ui`/`ease`** | — | — | — | **Ship** | Verified | — | — | + `login` | — |
| **`apps/web` (Docs + Playground + System Composer)** | — | — | — | — | — | **Ship** | — | — | + Hub |
| **Specialist Studios + Stage 2 Gateway (`/s/<hash>.json`)** | — | — | — | — | — | — | **Ship** | — | — |
| **Wave 2 Pro (KV/D1 ₹0 → R2 + `/pro/verify` + `pro-preview.satisium.com`)** | — | — | — | — | — | — | — | **Ship** | — |
| **Wave 3 Marketplace Hub (`apps/web` + `D1` + `R2` + Gate)** | — | — | — | — | — | — | — | — | **Ship** |

---

## 4. Execution Risk Register & Anti-Regression Safeguards

| Risk | Likelihood | Mitigation Locked Into This Roadmap |
| --- | --- | --- |
| **Scope Creep Into Studio / Web UI Before Engine Locks** | High | Phase 3 (`S2`) and Org End State (`S6`) act as hard release gates; neither `apps/web` nor any Specialist Studio repo is built until Chromium/WebKit/Firefox Playwright and `<300ms` tokenizer gates pass and `S2`–`S6` complete. |
| **Hat 1 / Hat 2 CSS Bleed in `apps/web` & Studios** | Medium | Hat 1 consumes Satisium Org's detached output (compiled from the private org brand hierarchy) for the app shell, while Hat 2 isolates `@satisium/design-core` live previews inside scoped subtrees (`data-*-scope`) so preview edits never mutate host UI. |
| **Breaking Live Shipped Apps (`ui` / `ease`) During Churn** | Medium | `S2`–`S4` prove the engine, 4-layer fixtures, the private org brand hierarchy, `satisium-core`, and the private module vault before `ui` and `ease` converge in `S5`. |
| **Brittle `adopt` Codemod Rules** | High | `npx satisium adopt` is deferred to `S5` (Phase 5) and hardened directly against all 49 primitives / 127 registry items in `ui.satisium.com` rather than synthetic guesses. |
| **Compiler Drift Between CLI, `apps/web` & Studios** | Medium | Neither `apps/web` nor Specialist Studios copy compiler source files; all import `@satisium/design-core` directly in Hat 2, guarded by CI's zero-polyfill `esbuild --platform=browser` check. |
| **Premature Paid Storage / Pro Source Leaks** | High | Stage 1 (`/ds/*`) and Stage 2 (`/s/<hash>.json`) run at `₹0` with zero database; Wave 2 Pro launches at `₹0` / zero credit card on Private Cloudflare KV/D1 before migrating to Private R2 post-revenue, bans Pro JSONs in static `public/` assets, and isolates live previews on minified `pro-preview.satisium.com`. |
| **Vendor Lock-In Driving Away `shadcn` Devs** | Medium | `S2` (Phase 2) ships `/ds/guard.json` as a 10-second standalone AI anti-drift wedge and enforces detached, 100% unbranded Split-Target output files across every installed artifact. |

---

All 6 white papers (**Color v1.6**, **UI Typography v1.9**, **Motion v1.6**, **Master Design System v1.5**, **Platform Architecture v1.0**, and **Phased Execution Roadmap v1.0**) are locked and aligned to the `satisium/design-system` workspace.