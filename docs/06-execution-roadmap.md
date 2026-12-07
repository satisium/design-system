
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

This roadmap enforces four non-negotiable sequencing rules across every human and AI coding session:

1. **Headless Engine & Verification Before UI:** Zero browser Studios, zero docs sites, and zero product migrations begin until `packages/core`, `packages/checker`, `packages/registry`, and the 3-browser Playwright + `<300ms` tokenizer gate pass 100%.
2. **Greenfield Dogfood Before Live App Upgrades:** Prove the compiled contract end-to-end inside **`apps/web`** (Docs + Live Playground + initial System Composer) wearing both Hat 1 (Satisium Org detached output) and Hat 2 (isolated `@satisium/design-core` live preview) before touching shipped production repos (`ui.satisium.com` and `ease.satisium.com`).
3. **Write Codemods Against Real Code:** Split the CLI in two. Build the local compiler runner (`build` / `dev`) in Phase 1, but harden `npx satisium adopt` *while* migrating real `ui.satisium.com` components (`49` primitives / `127` registry items) in Phase 5—never in a vacuum.
4. **Static Registry → Stateless Edge → Database Storage (Strictly Last):** Ship public installs and 2–3 MIT presets via Gear 1 static JSON at the end of Phase 2 (`₹0`), power Studio custom shares via a stateless `/s/<hash>.json` Worker in Phase 6A (`₹0`, zero DB), validate revenue with private Pro packs in Phase 6B, and introduce D1/Postgres + Publish Gate + Marketplace Hub inside `apps/web` only in Phase 6C.

---

## 1. End-to-End Execution Flow & Phase Gates

```mermaid
flowchart LR
  P0["<b>Phase 0</b><br/>Org Audit &amp;<br/>Repo Bootstrap<br/><i>docs/01..06 + CI</i>"]
  P1["<b>Phase 1</b><br/>Headless Engine<br/><i>packages/core +<br/>Host Loader</i>"]
  P2["<b>Phase 2</b><br/>Governance &amp;<br/>Gear 1 Registry<br/><i>https://r.satisium.com</i>"]
  P3{"<b>Phase 3 GATE</b><br/>4-Layer QA<br/><i>Vitest • 3-Browser<br/>&lt;300ms • AI Test</i>"}
  P4["<b>Phase 4</b><br/>apps/web<br/><i>Docs + Playground +<br/>System Composer</i>"]
  P5["<b>Phase 5</b><br/>Public CLI &amp;<br/>Live Upgrades<br/><i>ui (49/127) → ease</i>"]
  P6A["<b>Phase 6A</b><br/>Specialist Studios<br/><i>color/type/motion +<br/>/s/&lt;hash&gt; Worker</i>"]
  P6B["<b>Phase 6B</b><br/>Wave 2 Pro<br/><i>/pro/* + R2 +<br/>Bearer Auth</i>"]
  P6C["<b>Phase 6C</b><br/>Wave 3 Market<br/><i>D1 + R2 + Publish Gate<br/>+ Hub in apps/web</i>"]

  P0 --> P1 --> P2 --> P3
  P3 -->|"pass"| P4
  P4 -->|"ergonomic fixes"| P1
  P4 --> P5
  P5 --> P6A --> P6B --> P6C

  classDef prep fill:#1e293b,stroke:#94a3b8,stroke-width:1.5px,color:#f8fafc
  classDef build fill:#111827,stroke:#60a5fa,stroke-width:1.5px,color:#f8fafc
  classDef gate fill:#172554,stroke:#f59e0b,stroke-width:2px,color:#fef3c7
  classDef prove fill:#261a12,stroke:#fb923c,stroke-width:1.5px,color:#f8fafc
  classDef scale fill:#0f241f,stroke:#34d399,stroke-width:1.5px,color:#f8fafc

  class P0 prep
  class P1,P2 build
  class P3 gate
  class P4,P5 prove
  class P6A,P6B,P6C scale

```

---

## 2. Phase-by-Phase Execution Plan

### Phase 0 — GitHub Org Audit, Repo Bootstrap & Spec Lock

**Objective:** Confirm the `@satisium` GitHub organization layout is clean and establish `satisium/design-system` with locked specs and CI before writing compiler code.

**Deliverables:**

1. Audit `@satisium` GitHub org repos, domain bindings (`https://r.satisium.com`, `ui.satisium.com`, `ease.satisium.com`, `assets.satisium.com`), and shared `.github` workflows.
2. Create public MIT repository `satisium/design-system` with `pnpm` workspace scaffolding (`packages/{core,checker,presets,registry,cli}`, `apps/*` for Phase 4+ `apps/web`, `fixtures/`, and `docs/`).
3. Commit all 6 locked white papers into `docs/01-color-spec.md` through `docs/06-execution-roadmap.md`.
4. Register `satisium/design-system` and `https://r.satisium.com` in `satisium-org/ontology.json` and record the Gen 1 Socket ADR in `DECISIONS.md`.
5. Wire `.github/workflows/ci.yml` (`ci.yml@v1`) and `.github/workflows/deploy-registry.yml` (`deploy-pages.yml@v1` → Gear 1 Cloudflare Pages project for `https://r.satisium.com`).

**Explicit Out-of-Scope:** Writing compiler math, touching `ui`, `ease`, `satisium-core`, or `satisium-modules`.

**Hard Pass/Fail Exit Gate:**

* `satisium-org` governance check (`verify-org.mjs`) is green.
* `satisium/design-system` CI runs cleanly on a smoke commit.
* `https://r.satisium.com` resolves over HTTPS with valid CORS (`*`) and `application/json` headers.

---

### Phase 1 — Headless Pure-TS Engine (`packages/core` + Host Loader)

**Objective:** Implement all four web-platform socket compilers and the local host loader with 100% browser isomorphism and zero UI coupling.

**Deliverables:**

1. **Shared Foundation (`packages/core/src/shared/`):**
* Canonical TypeScript config schemas (`ColorConfig`, `TypeConfig`, `MotionConfig`, `SurfaceConfig`), `VirtualFileMap` (`Record<FilePath, FileContent>`), and the strict 4-pass deterministic merge engine (`preset` → `extends` → local → `scopes`).
* Shared pure-JSON preset conformance validator (`validate-preset.ts`) reused later by CI, Studios, and Marketplace Publish Gate.


2. **Color v1.6 Compiler (`packages/core/src/color/`):**
* Generalized `1..N` runtime `modes` registry (`scheme`, `default`, `extendsMode` cycle check, `invertTo`, `prefersColorScheme`) + native `next-themes` (`class` / `data-theme`) interop.
* Three authoring gears (OKLCH seed helpers, cycle-checked semantic aliases, unconditional manual `oklch()` overrides) + non-blocking WCAG 2.2, APCA ($L^c$), and sRGB/P3 gamut diagnostics.
* Pluggable `standards/` (`shadcn`, `minimal`, `none`, custom contract objects) and `adapters/` (`tailwind-v4.ts` with configurable `lockPalette` and `allowBlackWhiteScrims`).
* Safe `scopeMode: "selectors"` default (5-tier specificity ladder, `color-scheme` on every block, Dead-Variable Elimination, Complete Scope Emission, sibling `initial` resets, full polarity & inversion parity) + opt-in `scopeMode: "scope"`.
* Per-cell deterministic hue-preserving `@layer color.safety` binary lightness search (`>= 7.0:1` muted ink, `>= 3.0:1` borders, deduplicated static `oklch()` literals, zero `var()` cycles).
* Emits `color.generated.css` (<=20-line neutral Manifest), `color.generated.d.ts`, `color.contract.json`, and opt-in `color.tailwind.css`.


3. **UI Typography v1.9 Compiler (`packages/core/src/type/`):**
* Pure-TS SFNT table parser (`head`, `hhea`, `OS/2`) accepting `fontBuffers` + injectable `decompressWoff2` to emit single-baseline calibrated fallback `@font-face` rules (`Arial`, `Times New Roman`, `Courier New`) + `type.preload.json`, alongside `hostVar` (`next/font/google`) and external stylesheet stacks.
* Lean Tier 1 UI tag floor (`h1`–`h6`, `p`, `small`, `code`, form controls—zero prose tags), 7-role Compact App Micro-Scale, 16-property atomic role resets, zoom-safe `svi`/`cqi` clamps + WCAG 1.4.4 audit, and progressive `text-box-trim`.
* Safe `scopeMode: "selectors"` `.typeset` quarantine across both `type.base` and `type.safety`, real `(0,1,1)` `[data-type-resume]` restoration, generalized N-scope `revert-layer` isolation, coarse-pointer `16px` guard, native `:lang(...)` unitless leading floor, and `.truncate` / `line-clamp-*` descender guards.
* Emits `type.generated.css`, `type.generated.d.ts`, `type.preload.json`, `type.contract.json`, and opt-in `type.tailwind.css`.


4. **Motion v1.6 Compiler (`packages/core/src/motion/`):**
* Closed-form analytical ODE solver across $\zeta < 1$, $\zeta = 1$, and $\zeta > 1$ with locked constants ($|x(t)-1| \le 0.001$ & $|\dot{x}(t)| \le 0.001$ settle, `95%` perceptual envelope, RDP $\varepsilon = 0.002$ capped at `32` points strictly monotonic for $\zeta \ge 1$, least-squares `cubic-bezier()` fallback clamped to $y \in [0, 1]$ for $\zeta \ge 1$).
* Pre-computed perceptual exit tokens (`--motion-surface-exit`, `--motion-overlay-enter/exit`, `--motion-drawer-exit`) mirrored 1:1 in `TRANSITIONS_BY_SCOPE`, composable `:where(.motion-press)` + disabled-guarded `.motion-press`, single-emitter Tailwind v4 routing, safe `{ style }` preset merging, opt-in overlay/popover/view-transition/WAAPI adapters, and `120ms` event-safe `@layer motion.safety`.
* Emits `motion.generated.css`, zero-import `motion.generated.ts`, `motion.generated.d.ts`, `motion.contract.json`, and opt-in `motion.tailwind.css`.


5. **Surface v1.3 & Local Build Runner (`packages/core/src/surface/` + `packages/cli/src/host-loader.ts`):**
* Static `surface.css` v1.3 (`@layer surface`, `--radius`, cycle-free `--surface-radius-*` / `--surface-shadow-*`, `light-dark()` + `@supports not` 4-pass fallback).
* Host Loader executing strip-only `.config.ts` (Node `>= 22.6` native type-stripping), resolving `preset` + `extends` chains + `.woff2` buffers + `zlib.brotliDecompressSync`, and implementing atomic local `build` / `dev` (write temp → rename) plus the copy-owned `scripts/design-build.mjs` + `.d.ts` generator.



**Explicit Out-of-Scope:** Public `npx satisium init` / `adopt` codemod, Studio UI, Marketplace workers.

**Hard Pass/Fail Exit Gate:**

* `esbuild packages/core/src/index.ts --platform=browser --bundle` succeeds with **zero** Node polyfills and **zero** React/DOM dependencies.
* Running `compileColor`, `compileType`, and `compileMotion` twice on identical resolved chains produces byte-for-byte identical `VirtualFileMap` hashes.
* Zero `@theme`, `@utility`, Tailwind directives, host layer names, or Satisium brand strings appear inside any core `*.generated.css` or `surface.css`.

---

### Phase 2 — Universal Governance, MIT Presets & Gear 1 Static Registry (`packages/{checker,presets,registry}`)

**Objective:** Ship the universal `<300ms` zero-dependency AI anti-drift harness, 2–3 MIT reference presets, and live static JSON distribution on `https://r.satisium.com`.

**Deliverables:**

1. **Universal Tokenizer Checker (`packages/checker/`):**
* Single-pass zero-dependency lexer (`lexer.ts`) skipping JS/CSS comments, inline SVG attributes (`fill="#000"`), and non-class strings.
* Builds **one identical universal `scripts/check-design-contract.mjs`** supporting:
* Sidecar mode: auto-discovers `src/styles/{color,type,motion}/*.contract.json` (`<2ms` `JSON.parse`) to enforce exact active socket rules and cross-scope `paths`.
* Standalone `/guard.json` mode: auto-detects standard `shadcn` repos (no `*.contract.json`) to block raw color literals, unregistered palettes, `dark:*` color overrides, arbitrary spacing/type/surface brackets, `transition-all`, and inline magic springs without CSS migration.
* `--changed`, `--staged`, `--warn`, built-in `ignorePaths`, and auditable `// *-engine-ignore:` escape hatches.


* 100% unbranded `AGENTS.md` and `.agents/skills/{color,typography,motion,ui-port}/SKILL.md` templates.


2. **MIT Reference Presets (`packages/presets/`):**
* **`neutral`** (clean monochrome default with 4 modes `light`/`sepia`/`dark`/`dim`, `app` + `landing` scopes, `standard: "shadcn"`).
* **`editorial`** (contrasting warm serif/accent pack proving 0-JSX hot-swap across every layer).
* Both authored strictly as pure declarative JSON (`*.preset.json`) passing `validate-preset.ts` and shipping with `hostVar` / system fonts (zero inlined `.woff2` binaries).


3. **Static `shadcn` Registry Serializer (`packages/registry/`):**
* Serializes Virtual File Maps into root-relative `registry:file` (`~/`) JSON payloads with `"dependencies": []`:
* `/registry.json` (`@satisium` namespace index)
* `/guard.json` (10-second standalone `shadcn` AI anti-drift wedge)
* `/system.json` (Full default 4-layer stack + governance)
* `/color.json`, `/type.json`, `/motion.json`, `/surface.json` (standalone sockets—each shipping the identical universal `check-design-contract.mjs`)
* `/presets/neutral.json`, `/presets/editorial.json`


* Runs `shadcn registry validate` in CI and deploys `dist/` to Gear 1 Cloudflare Pages (`https://r.satisium.com`).



**Explicit Out-of-Scope:** Stateless `/s/*` Worker, D1/R2 storage, Studio UI, commercial `/pro/*` routes.

**Hard Pass/Fail Exit Gate:**

* `shadcn registry validate` passes with 0 errors across every emitted JSON item.
* `npx shadcn@latest add https://r.satisium.com/guard.json`, `https://r.satisium.com/color.json`, and `https://r.satisium.com/system.json` (and local dev server pre-deploy equivalents) install cleanly into fresh test repos with 0 runtime dependencies added to `package.json`.
* Installing `/color.json` followed by `/type.json` preserves both contracts without overwriting Color verification rules.

---

### Phase 3 — 4-Layer Pre-App Verification Gate (`fixtures/`)

**Objective:** Prove mathematically and empirically in real browsers that there is zero lag, zero jitter, zero cascade conflict, zero race condition, and zero AI drift before any real product adopts the engine.

**Deliverables (4 Automated Verification Suites inside `fixtures/`):**

1. **Layer 1 — Vitest Unit, Math & Determinism Suite:**
* Verifies 4-pass merge + `extendsMode` cycle errors, OKLCH / WCAG 2.2 / APCA / P3 math, per-cell binary high-contrast `>= 7.0:1` & `>= 3.0:1` bounds, SFNT single-baseline metric math, WCAG 1.4.4 fluid ratios, closed-form analytical ODE settling/perceptual/RDP/Bézier parity ($\zeta < 1$, $\zeta = 1$, $\zeta > 1$), and browser-bundle purity.


2. **Layer 2 — Playwright Cross-Browser Computed-Style Suite (Chromium, WebKit & Firefox):**
* Runs against both `fixtures/nextjs-tw4` (with `next-themes`, `motion/react`, `.typeset`, and SSR pre-hydration flash check) and `fixtures/plain-html` (0 Tailwind, 0 React):
* 1-mode config emits 0 unused mode selectors; `1..N` modes (`light`, `sepia`, `dim`, `dark`) switch cleanly across `app` & `landing` scopes; every block computes correct `color-scheme`; `surface.css` `light-dark()` specular rims track every custom mode and nested inversion; forced-mode parent → scoped child, scoped descendant invert (preserving `--hero-glow`), and local double-inversion resolve accurately; `@layer color.safety` boosts contrast statically without hue clashing or cycles.
* UI Typography floor excludes `ul`/`ol`/`li`/`pre`/`blockquote`; `.typeset` + `lang="ja"` preserves prose leading; `[data-type-resume]` restores UI tags cleanly over `.typeset`; N-scope exclusive roles revert via `revert-layer`; nested `<span lang="en">` inside `<html lang="ja">` keeps English transform; `.truncate` & `line-clamp-*` disable `text-box-trim`; coarse-pointer inputs compute `>= 16px`.
* `.motion-micro.motion-press` composes cleanly and blocks disabled clicks; pre-computed exits match `TRANSITIONS_BY_SCOPE` 1:1; rapid open/close/interrupt toggle cycles under both normal and `prefers-reduced-motion: reduce` (`120ms`) never stall unmount callbacks; nested foreign scopes neutralize `[data-motion-hero]`.




3. **Layer 3 — Noisy Corpus & Sub-300ms Tokenizer Benchmark (`fixtures/corpus-noisy/`):**
* Runs `scripts/check-design-contract.mjs` across 300 realistic TSX/CSS/Vue/Astro files containing SVGs (`fill="#000"`), comments, `emails/`, `opengraph-image.tsx`, and 40 planted violations across all 5 layers.


4. **Layer 4 — Preset Hot-Swap & Live Autonomous AI Drift Test:**
* Hot-swaps `neutral` ↔ `editorial` via registry install with **0 JSX edits** and verifies visual/computed change across all layers.
* Prompts an AI coding agent to build 3 realistic UI screens (dense SaaS dashboard panel, landing hero + CTA, and `.typeset` article with embedded `[data-type-resume]` inverted widget) using only Manifest Headers, `SKILL.md`, and the post-edit `verify:design:fast` hook.



**Hard Pass/Fail Exit Gate (Master Release Lock):**

* 100% Vitest pass rate + 100% Playwright pass rate across **Chromium, WebKit, and Firefox**.
* Tokenizer achieves **0 false positives**, **100% catch rate** on planted violations, and runs in **`<300ms`** across 300 files.
* Preset hot-swap succeeds with **0 JSX diffs**, and autonomous AI screen generation finishes at **0 `verify:design` violations**.
* **Milestone Unlocked:** Publish Tier 1 static registry live to `https://r.satisium.com` (public `/guard.json` and `/system.json` ready for external `shadcn` adoption).

---

### Phase 4 — `apps/web` Greenfield Consumer #1 (Docs, Playground & Initial System Composer)

**Objective:** Build **`apps/web`** inside `satisium/design-system` (Docs + Live Interactive Playground + initial **System Composer** combining Color, Type, Motion & Surface) as the first real greenfield consumer proving both **Hat 1** and **Hat 2** before touching shipped products.

**Deliverables:**

1. **Two-Hat Isolation Architecture inside `apps/web`:**
* **Hat 1 (App Shell):** Style `apps/web`'s host shell, navigation, and `.typeset` docs strictly via **Satisium Org's detached compiled output** (`Org Base → Group Extensions → Repo Extensions`—*Quiet Precision* palette, fonts, and `allowBlackWhiteScrims: false`) installed as self-contained `src/styles/*` files with zero tie back to `packages/core`.
* **Hat 2 (Interactive Preview Canvas):** Isolate `@satisium/design-core` inside dedicated preview subtrees (`data-color-scope`, `data-type-scope`, `data-motion-scope`) to compile and preview user and System Composer configs live at 120fps without bleeding into the Hat 1 app shell.
2. **Core Surfaces in `apps/web`:** Interactive documentation articles (`.typeset` + `[data-type-resume]` embedded widgets), `1..N` `next-themes` switcher, live playground, and initial 4-layer **System Composer** exporting detached files.
3. **AI Anti-Drift Loop & DX Hardening:** Wire `.claude/settings.json` post-edit `verify:design:fast` hook, validate SSR pre-hydration theme switching, and backport any config/Manifest/checker ergonomic fixes into `packages/*` with regression tests.

**Explicit Out-of-Scope:** Upgrading `ui` or `ease`, launching Specialist Studios, Wave 2 `/pro/*` billing, building Marketplace D1/R2 storage.

**Hard Pass/Fail Exit Gate:**

* `apps/web` ships live on Gear 1 Cloudflare Pages with `verify:design` green in CI, 0 Hat 2 preview styles leaking into the Hat 1 shell, 0 hydration/theme-flash regressions, and clean Lighthouse/CLS scores.

---

### Phase 5 — Public Thin CLI (`init` + `adopt`) & Live Ecosystem Upgrades (`ui` → `ease`)

**Objective:** Finalize the optional `npx satisium` CLI using real brownfield migration lessons, and upgrade `ui.satisium.com` first and `ease.satisium.com` second onto **Satisium Org's detached compiled output** (`Org Base → Group Extensions → Repo Extensions`).

**Deliverables:**

1. **Finalize Optional `packages/cli` (`npx satisium`):**
* `npx satisium init`: Auto-detects `src/` vs. root and host stack (Next.js, Vite, Astro, SvelteKit, plain HTML), installs unbranded detached contract files, safely prepends line-1 `@layer` order to `globals.css`, adds `package.json` scripts, and optionally writes `.claude/settings.json`.
* `npx satisium adopt <path>`: Deterministic AST/token codemod rewriting pasted `shadcn/ui`, Base UI, Magic UI, Origin UI, and Aceternity UI primitives (raw grays → semantic tokens, heading utilities → bare tags or Compact App Micro-Scale roles, `transition-all` → `motion-micro motion-press`, Radix `animate-in` → `data-motion-adapter="surface"`).
* Publish thin `satisium` CLI to npm strictly as a one-shot `npx` utility (never added to consumer `dependencies`).


2. **Live Upgrade #1 — `ui.satisium.com` (`49` primitives / `127` registry items):**
* Install Satisium Org's detached compiled output + `--changed` git-diff ratchet, run `npx satisium adopt` + `.agents/skills/ui-port/SKILL.md` across all `49` primitives (`127` registry items), harden every codemod edge case discovered, and verify 0 visual regressions and 0 `verify:design` violations.


3. **Live Upgrade #2 — `ease.satisium.com`:**
* Apply the proven migration playbook to align `ease`'s UI shell cleanly onto Satisium Org's detached compiled output while keeping `ease` strictly scoped as a standalone curve workbench (zero motion token architecture inside `ease`).


4. **Org Template Alignment (`satisium-core` & `satisium-modules`):**
* Align `satisium-core` and `satisium-modules` onto Satisium Org's detached output once `ui` and `ease` prove the migration, keeping template repositories cleanly decoupled from `satisium/design-system` compiler internals.



**Hard Pass/Fail Exit Gate:**

* All `49` primitives / `127` registry items in `ui.satisium.com` pass `verify:design` with 0 violations and 0 visual regressions.
* `ease.satisium.com` passes `verify:design` with zero curve-tool regressions.
* `npx satisium init` succeeds cleanly on both a fresh Next.js + Tailwind v4 app and a plain HTML/CSS project with 0 runtime dependencies added.

---

### Phase 6 — Specialist Studios, Wave 2 Pro Storefront & Wave 3 Marketplace Hub

**Objective:** Scale from an engine, static registry, and `apps/web` composer into independent Specialist Studios, a commercial Pro storefront, and a multi-creator Marketplace Hub inside `apps/web`—without ever rewriting the declarative `*.preset.json` schema or bloating `packages/core`.

#### Phase 6A — Specialist Studios (`color`, `type`, `motion`) + Stateless Snapshot Worker (`₹0`, Zero DB)

* Launch independent client-side **Specialist Studios** (`color.satisium.com`, `typeset.satisium.com`, `motion.satisium.com`) as separate product repos enforcing the **Two-Hat Isolation Rule**: Hat 1 styled by Satisium Org's detached compiled output, and Hat 2 importing `@satisium/design-core` directly inside an isolated preview canvas (zero copy drift) for 120fps audits across `1..N` modes, scopes, WCAG/APCA/P3, `.typeset`, and ODE spring curves.
* Deploy **Tier 2 Stateless Gear 2 Worker (`https://r.satisium.com/s/<hash>.json`)** decoding compressed Studio and `apps/web` System Composer URL hashes, compiling via bundled `packages/core` in `<5ms`, and serving `immutable` edge-cached `registry-item.json` snapshots for one-click `npx shadcn@latest add` installs—at `₹0` with zero database rows.
* **Exit Gate:** Editing any parameter in a Specialist Studio or `apps/web` System Composer and running the generated `npx shadcn@latest add https://r.satisium.com/s/<hash>.json` command installs a detached, unbranded, `verify:design`-green contract in `<5s`.

#### Phase 6B — Wave 2 First-Party Pro Storefront (`/pro/*`)

* Create a **private** Pro catalog repository (isolated from public MIT `satisium/design-system`) holding curated commercial 4-layer Full System Packs in pure declarative `preset.json`.
* CI validates each pack via `packages/core`, writes immutable compiled JSON to private **Cloudflare R2**, and serves `https://r.satisium.com/pro/<slug>.json` through a **Gear 2 Auth Worker** verifying `Authorization: Bearer ${SATISIUM_LICENSE_KEY}` sent natively by `shadcn` CLI via `components.json` against Merchant of Record license records.
* **Exit Gate:** Valid Bearer key installs `@satisium-pro/<pack>` cleanly with 0 JSX edits; invalid/missing key returns `401`; MIT `satisium/design-system` remains completely clean of proprietary assets.

#### Phase 6C — Wave 3 Open Creator Marketplace (`/m/*` + Hub in `apps/web`)

* Provision **Cloudflare D1 / Postgres** (catalog metadata, atomic 4-socket pack manifests, search, creator profiles, semver history, licenses) + **Cloudflare R2** (immutable compiled `slug@1.0.0.json` artifacts).
* Deploy the **Publish Gate Worker** accepting strictly schema-validated pure declarative JSON (zero arbitrary creator JS/TS/CSS), running `packages/core` conformance checks automatically, minting machine-verified badges (`shadcn-ready`, `4 Modes`, `WCAG AAA`, `0 KB JS`, `Reduced-Motion Safe`), writing immutable artifacts to R2, and indexing metadata in D1.
* Launch the **Marketplace Hub inside `apps/web`** (search, live Hat 2 interactive sandboxes, one-click **Open in System Composer / Specialist Studio → Remix → Publish**, and creator payout integration).
* **Exit Gate:** Malicious or non-conformant submissions (raw CSS/JS, broken contrast, cyclic aliases, illegal commercial `.woff2` payloads) are rejected automatically by the Publish Gate; public `/m/*` downloads serve edge-cached R2 artifacts at `<15ms` with zero runtime compile CPU.

---

## 3. Feature Arrival Matrix (What Lands When)

| Capability | Phase 0 | Phase 1 | Phase 2 | Phase 3 | Phase 4 | Phase 5 | Phase 6A | Phase 6B | Phase 6C |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **Pure-TS Compilers (`packages/core`)** | — | **Ship** | — | Verified | Refined | — | Imported | Imported | Imported |
| **Local Build Runner (`build`/`dev`/`design-build.mjs`)** | — | **Ship** | — | Verified | Used | — | — | — | — |
| **Universal `<300ms` Checker & `/guard.json`** | — | — | **Ship** | Verified | Used | Used | — | — | — |
| **Static Registry (`https://r.satisium.com`, 2–3 MIT Presets)** | Domain | — | **Ship** | Verified | Used | Used | — | — | — |
| **3-Browser Playwright & Live AI Drift Gate** | — | — | — | **Pass** | — | CI Guard | — | — | — |
| **`apps/web` (Docs + Playground + System Composer)** | — | — | — | — | **Ship** | — | — | — | + Hub |
| **Public Thin CLI (`npx satisium init` + `adopt`)** | — | — | — | — | — | **Ship** | — | — | — |
| **Live Upgrades (`ui` [49/127] → `ease` → Org templates)** | — | — | — | — | — | **Ship** | — | — | — |
| **Specialist Studios + Stateless `/s/<hash>.json`** | — | — | — | — | — | — | **Ship** | — | — |
| **Wave 2 Private Pro Packs (`R2` + `/pro/*` Auth)** | — | — | — | — | — | — | — | **Ship** | — |
| **Wave 3 Marketplace Hub (`apps/web` + `D1` + `R2` + Gate)** | — | — | — | — | — | — | — | — | **Ship** |

---

## 4. Execution Risk Register & Anti-Regression Safeguards

| Risk | Likelihood | Mitigation Locked Into This Roadmap |
| --- | --- | --- |
| **Scope Creep Into Studio / Web UI Before Engine Locks** | High | Phase 3 acts as a hard release gate; neither `apps/web` nor any Specialist Studio repo is built until Chromium/WebKit/Firefox Playwright and `<300ms` tokenizer gates pass. |
| **Hat 1 / Hat 2 CSS Bleed in `apps/web` & Studios** | Medium | Hat 1 consumes Satisium Org's detached output for the app shell, while Hat 2 isolates `@satisium/design-core` live previews inside scoped subtrees (`data-*-scope`) so preview edits never mutate host UI. |
| **Breaking Live Shipped Apps (`ui` / `ease`) During Churn** | Medium | Phase 4 proves both Hat 1 and Hat 2 inside `apps/web` first; `ui` and `ease` stay untouched until Phase 5. |
| **Brittle `adopt` Codemod Rules** | High | `npx satisium adopt` is deferred to Phase 5 and hardened directly against all 49 primitives / 127 registry items in `ui.satisium.com` rather than synthetic guesses. |
| **Compiler Drift Between CLI, `apps/web` & Studios** | Medium | Neither `apps/web` nor Specialist Studios copy compiler source files; all import `@satisium/design-core` directly in Hat 2, guarded by CI's zero-polyfill `esbuild --platform=browser` check. |
| **Premature Database / Ops Burden** | High | Tier 1 (`https://r.satisium.com` static) and Tier 2 (`/s/<hash>.json` stateless edge cache) run at `₹0` with zero database; D1 and R2 wait strictly until Phase 6B/6C. |
| **Vendor Lock-In Driving Away `shadcn` Devs** | Medium | Phase 2 ships `/guard.json` as a 10-second standalone AI anti-drift wedge and enforces detached, 100% unbranded output files across every installed artifact. |

---

All 6 white papers (**Color v1.6**, **UI Typography v1.9**, **Motion v1.6**, **Master Design System v1.5**, **Platform Architecture v1.0**, and **Phased Execution Roadmap v1.0**) are locked and aligned to the `satisium/design-system` workspace.