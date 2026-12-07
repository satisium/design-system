
# `satisium/design-system`: Platform, Registry, Studio & Marketplace Architecture Specification

**Document Type:** Platform Engineering, Monorepo, Distribution, Studio & Marketplace Architecture Specification

**Version:** 1.0 (Final Locked Production Platform Specification — Implementing **Color v1.6**, **UI Typography v1.9**, **Motion v1.6**, **Surface v1.3**, and **Master Design System v1.5**)

**Repository:** `satisium/design-system` *(Public, MIT License)*

**Primary Registry Origin:** `https://r.satisium.com` *(Gear 1 Static Cloudflare Pages + Gear 2 Edge Workers)*

**Target Audience:** Platform Architects, Tooling Engineers, Maintainers, AI Coding Agents

**Infrastructure Cost Baseline:** ₹0 / Zero-Credit-Card Launch (Gear 1 Static Direct Upload + Stateless Edge Caching), Scaling Smoothly to Commercial Pro & Creator Marketplace Tiers

---

## 0. Scope, Naming & Architectural Boundaries

### 0.1 Purpose of This Specification

Papers 1–4 lock the **universal web-platform contracts** (Color v1.6, UI Typography v1.9, Motion v1.6, Surface v1.3, Spacing/Layout, and Master v1.5 Governance). This specification (**Paper 5**) locks **how that standard is engineered, packaged, tested, distributed, visually authored in browser Studios, commercialized, and scaled into a multi-creator Marketplace**—without leaking vendor lock-in into any consumer repository.

### 0.2 Naming, Product vs. Org Boundary & Brand-Isolation Contract

* **Repository Name:** `satisium/design-system` — An independent public/commercial product repository alongside `satisium/ui` and `satisium/ease`, housing both the Machine (`packages/{core,checker,presets,registry,cli}`) and the flagship web UI (`apps/web`: Docs/Playground + **System Composer** combining Color, Type, Motion & Surface + **Marketplace Hub**).
* **Product vs. Org Boundary (Detached Consumer Output):** `satisium/design-system` is **not** an internal Satisium org repo storing Satisium's brand tokens. Every consumer—including Satisium Org itself (`Org Base → Group Extensions → Repo Extensions`), the independent Specialist Studios (`color`, `type`, `motion`), and `satisium/design-system`'s own `apps/web`—consumes **detached, self-contained output files** (`*.generated.*`, `surface.css`, `*.contract.json`, `SKILL.md`, `scripts/check-design-contract.mjs`) with zero tie back to the `satisium/design-system` repository.
* **Registry Origin:** `https://r.satisium.com` — Dedicated design-system registry origin cleanly separated from `https://ui.satisium.com/r/*` (animated UI components) and `https://satisium.com` (marketing/storefront hub).
* **Strict Left-vs-Right Branding Boundary:**
* **Left Side (Tooling & Platform — Branded Satisium):** The `satisium/design-system` repo (`packages/*` + `apps/web`), `https://r.satisium.com` registry host, `@satisium` / `@satisium-market` / `@satisium-pro` namespaces, optional `npx satisium` CLI, Specialist Studios, and Marketplace Hub.
* **Right Side (Installed Consumer Code — 100% Unbranded & Detached):** Every file written into a developer's repository (`design-system/*.config.ts`, `src/styles/*`, `scripts/check-design-contract.mjs`, optional `scripts/design-build.mjs`, `AGENTS.md`, `.agents/skills/{color,typography,motion,ui-port}/SKILL.md`, `preset: "neutral"` / `"editorial"`, and Manifest headers) contains **zero** Satisium branding and **zero** runtime `node_modules` dependencies. Even the `@satisium` entry in `components.json` can be deleted after installation without breaking builds or verification.

### 0.3 Explicit Architectural Non-Goals

* Storing Satisium Org's proprietary brand tokens, product-specific themes, or org governance files inside `satisium/design-system`.
* Storing hundreds of community or commercial presets inside `satisium/design-system` Git history (causes repo bloat, mixes MIT and proprietary licenses, and forces CI redeploys per submission).
* Copy-pasting compiler source code into separate Studio repositories (Specialist Studios and `apps/web` import `@satisium/design-core` directly inside their isolated Hat 2 preview subtree—zero drift).
* Accepting arbitrary executable `.js`, `.ts`, or raw `.css` uploads from third-party Marketplace creators (all preset submissions are strictly schema-validated pure declarative JSON compiled exclusively by trusted `packages/core`).
* Bundling binary `.woff2` font files inside `registry-item.json` payloads.
* Coupling `satisium/design-system` compiler internals or brand tokens into org starter templates (`satisium-core`, `satisium-modules`) or into the UI component repo (`satisium/ui`).

---

## 1. Complete End-to-End Platform Architecture

```mermaid
flowchart LR
  %% ==========================================================================
  %% SATISIUM/DESIGN-SYSTEM — COMPLETE HORIZONTAL ARCHITECTURE (v1.0)
  %% ==========================================================================

  subgraph COL1["1. ENGINE & QA — satisium/design-system (Public MIT Repo)"]
    direction TB

    LOADER["<b>Host Config Loader &amp; 4-Pass Merge</b><br/>• Chain: preset → extends → local → scopes<br/>• Node &gt;=22.6 strip-types / Studio fetch<br/>• Resolves extendsMode &amp; .woff2 buffers"]

    CORE["<b>Pure-TS Compilers (packages/core)</b><br/>• <b>Color v1.6:</b> 1..N modes, next-themes, OKLCH,<br/>  color-scheme, per-cell static high-contrast<br/>• <b>UI Type v1.9:</b> single-base SFNT / hostVar,<br/>  svi/cqi, .typeset quarantine + resume, 7 roles<br/>• <b>Motion v1.6:</b> analytical ODE (locked consts),<br/>  pre-computed exits, .motion-press, 120ms safety<br/>• <b>Surface v1.3:</b> @layer surface, light-dark()"]

    EXT["<b>Pluggable Contracts &amp; Adapters</b><br/>• Standards: shadcn (default), minimal, none, custom<br/>• Adapters: Tailwind v4 (opt-in), future DTCG / M3<br/>• Emits *.contract.json sidecars (&lt;2ms read)"]

    GOV_PKG["<b>Governance Generator (packages/checker)</b><br/>• Universal scripts/check-design-contract.mjs<br/>• Neutral AGENTS.md &amp; .agents/skills/*/SKILL.md<br/>• Standalone /guard.json shadcn auto-detect"]

    REG_PKG["<b>MIT Reference Presets &amp; Registry Builder</b><br/>• 2–3 MIT packs (neutral, editorial) + /guard.json<br/>• Virtual File Map → shadcn registry-item.json<br/>• CI gate: shadcn registry validate"]

    CLI_PKG["<b>Optional Thin CLI (packages/cli)</b><br/>• build / dev (atomic local recompile)<br/>• init (auto-wire globals.css + scripts + hook)<br/>• adopt (brownfield component codemod)"]

    QA["<b>Pre-Release Verification Gate (fixtures/)</b><br/>• Vitest: ODE / OKLCH / SFNT / browser purity<br/>• Playwright: Chromium + WebKit + Firefox<br/>• Tokenizer: 0 false positives, &lt;300ms / 300 files"]

    WEB_APP["<b>Flagship Web UI (apps/web)</b><br/>• Docs + Playground + System Composer (4-layer)<br/>• Wave 3 Marketplace Hub UI<br/>• Hat 1: Satisium Org detached CSS shell<br/>• Hat 2: Isolated @satisium/design-core preview"]

    LOADER --> CORE
    EXT --> CORE
    CORE --> REG_PKG
    GOV_PKG --> REG_PKG
    CORE --> CLI_PKG
    GOV_PKG --> CLI_PKG
    REG_PKG --> QA
    CLI_PKG --> QA
    CORE -->|"Hat 2 isolated preview"| WEB_APP
  end

  subgraph COL2["2. SPECIALIST STUDIOS &amp; CATALOG (Separate Product Repos)"]
    direction TB

    STUDIOS["<b>Specialist Authoring Studios</b><br/>• Color • Type / Typeset • Motion (separate repos)<br/>• Hat 1: Satisium Org detached CSS shell<br/>• Hat 2: Isolated @satisium/design-core canvas<br/>• Exports detached files OR compressed URL hash"]

    PRO_CAT["<b>First-Party Pro Catalog (Wave 2 — Private Repo)</b><br/>• Curated commercial 4-layer Full System Packs<br/>• Pure declarative preset.json (isolated from MIT)"]

    MARKET["<b>Wave 3 Marketplace Backend &amp; Hub (in apps/web)</b><br/>• Search, filters, live sandboxes &amp; remixing<br/>• Machine-verified badges (WCAG, modes, 0 KB JS)<br/>• Creator profiles, MoR checkout &amp; licensing"]

    MARKET -.->|"open / fork preset JSON"| STUDIOS
    WEB_APP <-->|"System Composer + Marketplace Hub"| MARKET
  end

  subgraph COL3["3. REGISTRY, STORAGE &amp; DELIVERY (https://r.satisium.com)"]
    direction TB

    GEAR1["<b>Tier 1: Gear 1 Static Registry (CF Pages — ₹0)</b><br/>• /registry.json (@satisium namespace)<br/>• /guard.json (10s shadcn AI anti-drift wedge)<br/>• /system.json, /color.json, /type.json,<br/>  /motion.json, /surface.json, /presets/*.json"]

    SNAP_W["<b>Tier 2: Stateless Snapshot Worker (₹0, 0 DB)</b><br/>• /s/&lt;hash&gt;.json<br/>• Decodes URL config → runs packages/core (&lt;5ms)<br/>• Edge-cached immutable registry-item.json"]

    PUB_W["<b>Tier 3/4: Publish Gate Worker (Wave 2–3)</b><br/>• Accepts pure JSON ONLY (0 arbitrary user code)<br/>• Validates contrast, cycles &amp; standard via core<br/>• Compiles immutable versioned v1.json artifacts"]

    STORAGE[("<b>Marketplace Storage (Wave 2–3)</b><br/>• D1 / Postgres: catalog, search, licenses, versions<br/>• Cloudflare R2: immutable compiled JSONs")]

    EDGE_MP["<b>Commercial &amp; Marketplace Edge Routes</b><br/>• /m/&lt;slug&gt;.json (@satisium-market — Public)<br/>• /pro/&lt;slug&gt;.json (@satisium-pro — Bearer Auth)"]

    CLI_DIST["<b>CLI Distribution Channels</b><br/>• Primary: npx shadcn@latest add @satisium/*<br/>• Optional: npx satisium init | adopt | build"]

    PUB_W -->|"index + write v1.json"| STORAGE
    STORAGE --> EDGE_MP
  end

  subgraph COL4["4. CONSUMERS &amp; DOGFOOD LOOP (0 Runtime Deps, Detached Output)"]
    direction TB

    C_FILES["<b>Detached, Self-Contained Output Files</b><br/>• Optional authoring: design-system/*.config.ts<br/>  + scripts/design-build.mjs (0 npm)<br/>• Runtime: globals.css (12-layer), surface.css,<br/>  *.generated.css/.d.ts, motion.generated.ts,<br/>  *.contract.json, opt-in *.tailwind.css<br/>• Governance: ≤20-line Manifests, AGENTS.md,<br/>  .agents/skills/*, check-design-contract.mjs"]

    EXT_DEVS["<b>External Devs &amp; shadcn Community</b><br/>• Level 1: /guard.json on existing shadcn repos<br/>• Level 2: Single socket (/color, /type, /motion)<br/>• Level 3: Full System + hot-swap presets (0 JSX edits)"]

    SAT_DOGFOOD["<b>Satisium Consumer #1 — Step 1: apps/web</b><br/>• Docs + Playground + initial System Composer<br/>• Proves Hat 1 (Org detached) + Hat 2 (live canvas)"]

    SAT_UPGRADE["<b>Satisium Consumer #1 — Step 2: Live Upgrades</b><br/>• 1st: ui.satisium.com (49 primitives / 127 items)<br/>• 2nd: ease.satisium.com (aligns shell cleanly)<br/>• Both consume Satisium Org detached outputs"]

    C_FILES --> EXT_DEVS
    C_FILES --> SAT_DOGFOOD
    SAT_DOGFOOD -->|"proven contract"| SAT_UPGRADE
  end

  CORE -->|"Hat 2 browser bundle"| STUDIOS
  CORE -->|"sandbox compiler"| MARKET
  CORE -->|"edge bundle"| SNAP_W
  CORE -->|"conformance + compile"| PUB_W

  QA -->|"CI Direct Upload"| GEAR1
  QA -->|"npm npx release"| CLI_DIST

  WEB_APP -->|"composer snapshot hash"| SNAP_W
  STUDIOS -->|"compressed hash"| SNAP_W
  STUDIOS -->|"submit pure preset JSON"| PUB_W
  PRO_CAT -->|"CI publish"| PUB_W
  MARKET <-->|"query / checkout / versions"| STORAGE

  GEAR1 -->|"npx shadcn add"| C_FILES
  SNAP_W -->|"npx shadcn add"| C_FILES
  EDGE_MP -->|"npx shadcn add"| C_FILES
  CLI_DIST -->|"init / adopt / build"| C_FILES
  STUDIOS -.->|"direct copy / download"| C_FILES

  SAT_DOGFOOD -.->|"ergonomic fixes"| LOADER
  SAT_UPGRADE -.->|"brownfield edge cases"| CLI_PKG

  classDef engine fill:#111827,stroke:#60a5fa,stroke-width:1.5px,color:#f8fafc
  classDef qa fill:#172554,stroke:#93c5fd,stroke-width:1.5px,color:#f8fafc
  classDef studio fill:#1e1b2e,stroke:#c084fc,stroke-width:1.5px,color:#f8fafc
  classDef edge fill:#0f241f,stroke:#34d399,stroke-width:1.5px,color:#f8fafc
  classDef storage fill:#0b1f2a,stroke:#38bdf8,stroke-width:1.5px,color:#f8fafc
  classDef consumer fill:#261a12,stroke:#fb923c,stroke-width:1.5px,color:#f8fafc

  class LOADER,CORE,EXT,GOV_PKG,PACKS_PKG,REG_PKG,CLI_PKG engine
  class QA qa
  class WEB_APP,STUDIOS,PRO_CAT,MARKET studio
  class GEAR1,SNAP_W,PUB_W,EDGE_MP,CLI_DIST edge
  class STORAGE storage
  class C_FILES,EXT_DEVS,SAT_DOGFOOD,SAT_UPGRADE consumer

  style COL1 fill:#0b1120,stroke:#3b82f6,stroke-width:2px,color:#93c5fd
  style COL2 fill:#141021,stroke:#a855f7,stroke-width:2px,color:#d8b4fe
  style COL3 fill:#071915,stroke:#10b981,stroke-width:2px,color:#6ee7b7
  style COL4 fill:#1c120c,stroke:#f97316,stroke-width:2px,color:#fdba74

```

---

## 2. Repository Architecture: `satisium/design-system` (Public MIT)

All engine source code (`packages/{core,checker,presets,registry,cli}`), the flagship web UI (`apps/web`), and verification harnesses (`fixtures/`) live inside **one lightweight `pnpm` workspace repository** (`satisium/design-system`) so every compiler, sidecar schema, and checker rule stays version-locked under a single CI pass.

### 2.1 Internal Monorepo Structure

```text
satisium/design-system/
├── .github/workflows/
│   ├── ci.yml                         # Calls satisium/.github ci.yml@v1 + Playwright + shadcn registry validate
│   └── deploy-registry.yml            # Calls satisium/.github deploy-pages.yml@v1 -> Gear 1 (r.satisium.com)
├── docs/                              # Locked 6-Paper Specification Suite
│   ├── 01-color-spec.md               # Color v1.6
│   ├── 02-typography-spec.md          # UI Typography v1.9
│   ├── 03-motion-spec.md              # Motion v1.6
│   ├── 04-master-design-system.md     # Master v1.5
│   ├── 05-platform-architecture.md    # This document (v1.0)
│   └── 06-execution-roadmap.md        # Phased Execution Roadmap
├── packages/
│   ├── core/                          # Browser-isomorphic pure-TS engine (ZERO Node fs/zlib/React imports)
│   │   ├── src/
│   │   │   ├── shared/                # 4-pass deterministic merge, VirtualFileMap types, validation errors
│   │   │   ├── color/
│   │   │   │   ├── compile-color.ts   # compileColor(resolvedChain) -> VirtualFileMap
│   │   │   │   ├── oklch.ts           # OKLCH helpers, WCAG 2.2, APCA (Lc), sRGB/P3 gamut, per-cell contrast solver
│   │   │   │   ├── standards/         # Pluggable validation contracts: index.ts, shadcn.ts, minimal.ts
│   │   │   │   └── adapters/          # Pluggable output emitters: tailwind-v4.ts (+ future dtcg.ts, m3.ts)
│   │   │   ├── type/
│   │   │   │   ├── compile-type.ts    # compileType(resolvedChain, fontBuffers?, decompressWoff2?)
│   │   │   │   ├── sfnt.ts            # Pure-TS SFNT table parser (head, hhea, OS/2) + single-baseline metrics
│   │   │   │   ├── fluid.ts           # Zoom-safe svi/cqi clamp generator + WCAG 1.4.4 audit
│   │   │   │   └── adapters/          # tailwind-v4.ts
│   │   │   ├── motion/
│   │   │   │   ├── compile-motion.ts  # compileMotion(resolvedChain) -> CSS + pure-data TS + .d.ts + sidecar
│   │   │   │   ├── ode.ts             # Closed-form analytical ODE solver, RDP linear(), least-squares bezier fit
│   │   │   │   └── adapters/          # tailwind-v4.ts, overlays.ts (radix, base-ui, react-aria, popover), waapi.ts
│   │   │   ├── surface/
│   │   │   │   └── generate-surface.ts# Generates static surface.css v1.3 (@layer surface + light-dark() + fallback)
│   │   │   ├── preset/
│   │   │   │   └── validate-preset.ts # Shared conformance validator used by CI, Studios & Publish Gate Worker
│   │   │   └── index.ts               # Public browser-safe exports (also published as @satisium/design-core)
│   ├── checker/                       # Governance generator & universal zero-dependency tokenizer
│   │   └── src/
│   │       ├── lexer.ts               # Fast single-pass TSX/Vue/Svelte/Astro/CSS lexer (skips comments & SVGs)
│   │       ├── rules/                 # color.ts, typography.ts, motion.ts, spacing-surface.ts, shadcn-guard.ts
│   │       ├── build-checker.ts       # Bundles standalone zero-dep `scripts/check-design-contract.mjs`
│   │       └── templates/             # Unbranded AGENTS.md & .agents/skills/{color,typography,motion,ui-port}/SKILL.md
│   ├── presets/                       # 2–3 MIT Reference Presets (pure declarative JSON only)
│   │   ├── neutral/                   # Clean neutral default (color.preset.json, type.preset.json, motion.preset.json, surface.json)
│   │   └── editorial/                 # Contrasting warm editorial pack (proves 0-JSX hot-swap)
│   ├── registry/                      # Static JSON Registry Serializer -> Gear 1 Cloudflare Pages
│   │   ├── src/
│   │   │   ├── serialize.ts           # VirtualFileMap -> shadcn registry-item.json (~/ root-relative targets)
│   │   │   └── build-registry.ts      # Emits dist/{registry.json,guard.json,system.json,color.json,...,presets/*.json}
│   │   └── public/_headers            # Cloudflare Pages CORS (*) + Content-Type: application/json
│   └── cli/                           # Thin Optional CLI (`satisium`) + Local Copy-Owned Builder Generator
│       └── src/
│           ├── host-loader.ts         # Node >= 22.6 native TS strip loader + extends chain + fs .woff2/zlib reader
│           ├── commands/              # init.ts, build.ts, dev.ts (debounced atomic write), adopt.ts
│           └── build-local-bundle.ts  # Emits optional 0-npm copy-owned `scripts/design-build.mjs` + `.d.ts`
├── apps/                              # Flagship Web Surface (Phase 4+)
│   └── web/                           # Docs/Playground + System Composer (4-layer) + Wave 3 Marketplace Hub
│       ├── src/styles/                # Hat 1: Satisium Org detached compiled output (Org Base → Group → Repo)
│       └── src/components/preview/    # Hat 2: Isolated @satisium/design-core live preview subtree
└── fixtures/                          # Private QA Harnesses (Never Deployed)
    ├── nextjs-tw4/                    # Next.js App Router + Tailwind v4 + next-themes + motion/react + .typeset
    ├── plain-html/                    # Zero-framework pure W3C CSS fixture
    ├── corpus-noisy/                  # 300-file tokenizer benchmark + SVGs + emails/ + opengraph-image.tsx
    └── playwright/                    # 3-browser computed-style test suite (Chromium, WebKit, Firefox)

```

### 2.2 Internal Package Dependency Graph

```mermaid
flowchart LR
  CORE["packages/core<br/>(Pure TS, 0 Node/React deps)"]
  CHECKER["packages/checker<br/>(Zero-dep lexer + SKILL templates)"]
  PRESETS["packages/presets<br/>(2–3 Pure JSON MIT Packs)"]
  REGISTRY["packages/registry<br/>(Static JSON Builder → https://r.satisium.com)"]
  CLI["packages/cli<br/>(Host Loader + init/build/dev/adopt)"]
  WEB["apps/web<br/>(Docs/Playground + System Composer + Marketplace Hub)<br/>Hat 1: Org detached CSS | Hat 2: Isolated CORE"]
  FIXTURES["fixtures/<br/>(Vitest + 3-Browser Playwright + 300-File Bench)"]

  CORE --> PRESETS
  CORE --> REGISTRY
  CHECKER --> REGISTRY
  PRESETS --> REGISTRY
  CORE --> CLI
  CHECKER --> CLI
  PRESETS --> CLI
  CORE -.->|"Hat 2 isolated preview only"| WEB
  REGISTRY --> FIXTURES
  CLI --> FIXTURES

  classDef pkg fill:#111827,stroke:#60a5fa,stroke-width:1.5px,color:#f8fafc
  classDef app fill:#1e1b2e,stroke:#c084fc,stroke-width:1.5px,color:#f8fafc
  classDef qa fill:#172554,stroke:#93c5fd,stroke-width:1.5px,color:#f8fafc
  class CORE,CHECKER,PRESETS,REGISTRY,CLI pkg
  class WEB app
  class FIXTURES qa

```

### 2.3 Hard Package Boundaries & Browser-Purity Invariant

1. **`packages/core` Is Strictly Pure & Synchronous:** Zero imports from `node:fs`, `node:path`, `node:zlib`, `process`, React, or any DOM global. CI enforces this with an automated browser-target bundle check (`esbuild --platform=browser --bundle`) that must pass with zero polyfills and zero warnings.
2. **Host Loader Isolation (`packages/cli/src/host-loader.ts`):** All filesystem operations—reading `design-system/*.config.ts` (via Node `>= 22.6` native type-stripping or lightweight CLI loader), walking relative `extends` paths, loading `.woff2` buffers into `Uint8Array`, and passing `zlib.brotliDecompressSync`—stay strictly inside `host-loader.ts` (for Node) or the Studio's client shell (for browser WASM Brotli). Both pass identical plain object chains into `packages/core`.
3. **Sidecar Contract Protocol (`*.contract.json`):** Every socket compiler emits a compact JSON sidecar alongside its generated CSS. `packages/checker` builds **one identical universal `scripts/check-design-contract.mjs`** bundled into every registry item (`/guard.json`, `/color.json`, `/type.json`, `/motion.json`, `/system.json`). At runtime, `check-design-contract.mjs` reads whichever `src/styles/{color,type,motion}/*.contract.json` files exist via `JSON.parse()` (`<2ms`)—so installing Color today and adding Typography next month never breaks or overwrites earlier verification rules.

---

## 3. Distribution & CLI Architecture: Native `shadcn` CLI vs. Optional `npx satisium` CLI

The platform adopts a **native-first distribution strategy**: `shadcn` CLI is the primary distribution channel for React/Tailwind developers, while a thin optional `npx satisium` CLI removes the remaining friction where `shadcn` CLI stops.

### 3.1 Exact Responsibility Matrix

| Workflow | Primary: `npx shadcn@latest add` | Optional: `npx satisium` CLI |
| --- | --- | --- |
| **Level 1: Drop-In AI Anti-Drift on Existing `shadcn` Repos** | `npx shadcn@latest add @satisium/guard` (or direct URL) — installs universal checker (`shadcn` auto-detect) + `AGENTS.md` + `SKILL.md` in 10 seconds with zero CSS migration. | Not required. |
| **Level 2 & 3: Single Socket, Full System & Preset Hot-Swaps** | `npx shadcn@latest add @satisium/color` / `system` / `presets/editorial` — supports `--dry-run`, `--diff`, `view`, and MCP discovery natively. | Not required for `shadcn` repos; available as `npx satisium add` for non-`shadcn` repos. |
| **Non-`shadcn` Stacks (Plain HTML, Astro, Svelte, Vue, CSS Modules)** | Requires `components.json` and React/Tailwind conventions. | **`npx satisium init`** works with zero `components.json`, emitting pure W3C CSS without `*.tailwind.css`. |
| **Host File Wiring (`globals.css` Line-1 `@layer` + `package.json` Scripts + AI Hook)** | Copies files cleanly via `registry:file` and displays exact 4-line paste instructions in `docs`. | **`npx satisium init`** auto-detects `src/` vs. root directory, safely prepends `@layer` line 1 to `globals.css`, adds `verify:design:fast` scripts, and optionally writes `.claude/settings.json`. |
| **Local Config Compilation (`design-system/*.config.ts`)** | Not applicable (static delivery only). | **`npx satisium build` / `dev`** (debounced atomic write-temp-then-rename) OR offline zero-npm **`node scripts/design-build.mjs`**. |
| **Porting External Components (`shadcn`, Base UI, Magic UI, Origin UI)** | No automated token/motion rewrite. | **`npx satisium adopt <path>`** runs a deterministic codemod rewriting raw grays, heading utilities, `transition-all`, and Radix `animate-in`, paired with `.agents/skills/ui-port/SKILL.md`. |

### 3.2 Dual Zero-Runtime-Dependency Consumer Modes

* **Static-Only Consumer Mode (Default for Registry & Studio Users):** Installs strictly compiled artifacts (`*.generated.*`, `*.contract.json`, `surface.css`, `SKILL.md`, `scripts/check-design-contract.mjs`). Zero config files, zero local compiler, zero npm dependencies. Users tweak visually in a Studio or System Composer and re-run `npx shadcn@latest add https://r.satisium.com/s/<hash>.json`.
* **Local Authoring Mode (Code-First Teams):** Adds `design-system/*.config.ts` (strip-only TS, zero npm imports) compiled via one-shot `npx satisium build` OR a neutral, copy-owned `scripts/design-build.mjs` + `scripts/design-build.d.ts` bundle. Neither mode ever adds a runtime design-system dependency to `package.json`.

### 3.3 Registry Schema & Hygiene Rules

1. **Root Namespace Index (`/registry.json`):** Follows the official `shadcn` registry index schema so consumers and MCP agents discover items cleanly via `@satisium/*`.
2. **Root-Relative `registry:file` Targets (`~/`):** Every item uses `type: "registry:file"` with explicit root-relative `target` paths (`~/src/styles/color/color.generated.css`, `~/scripts/check-design-contract.mjs`, `~/.agents/skills/color/SKILL.md`) and `"dependencies": []`. *(Repos without `src/` use `npx satisium init` auto-detection or `outDir` in config.)*
3. **CI Validation Gate:** Every build of `packages/registry` executes `shadcn registry validate` against all emitted JSON files before deploying to Cloudflare Pages.
4. **Edge Headers (`public/_headers`):** All `/*.json` routes serve `Content-Type: application/json; charset=utf-8` and `Access-Control-Allow-Origin: *` for CLI, MCP, and cross-origin Studio fetches.
5. **No Binary `.woff2` Inlining:** Static JSON carries strictly UTF-8 text. Public registry typography items ship with `hostVar` (`next/font/google`) or clean system/external stacks, never base64-bloated font binaries.

---

## 4. The 4-Tier Registry, Storage & Edge Delivery Architecture (`https://r.satisium.com`)

Splitting `https://r.satisium.com` into four infrastructure tiers matched to request physics keeps free public distribution at **₹0 with unlimited static bandwidth** while scaling cleanly into commercial Pro packs and a high-volume Creator Marketplace.

| Tier | Route Pattern | Infrastructure & Storage | Compile Timing & Cache Strategy | Cost & Rollout Wave |
| --- | --- | --- | --- | --- |
| **Tier 1: Public Static Registry** | `/registry.json`, `/guard.json`, `/system.json`, `/color.json`, `/type.json`, `/motion.json`, `/surface.json`, `/presets/<name>.json` | **Gear 1 Cloudflare Pages** (Direct Upload from `satisium/design-system` CI via `deploy-pages.yml@v1`). | Pre-compiled in CI; pure static CDN files (`public, max-age=3600, s-maxage=86400`). | **₹0** (`0/500` build quota, unlimited static bandwidth) — **Build Now (Phase 2)**. |
| **Tier 2: Ephemeral Studio Snapshots** | `/s/<hash>.json` | **Gear 2 Stateless Cloudflare Worker** (Zero DB, Zero R2). | Decodes compressed config from URL hash, runs bundled `packages/core` in `<5ms` CPU, caches response with `Cache-Control: public, max-age=31536000, immutable`. | **₹0** (edge cache absorbs repeat installs; zero storage growth from throwaway edits) — **Studio Launch**. |
| **Tier 3: First-Party Pro Packs** | `/pro/<slug>.json` | Private Git repo → CI pre-compiles into private **Cloudflare R2**; served via **Gear 2 Auth Worker**. | Worker validates `Authorization: Bearer ${SATISIUM_LICENSE_KEY}` sent natively by `shadcn` CLI against Merchant of Record license records, then streams private R2 JSON. | **₹0–$5/mo** (zero R2 egress fees) — **Wave 2 Storefront**. |
| **Tier 4: Open Creator Marketplace** | `/m/<slug>.json` *(Public)* & `/m/pro/<slug>.json` *(Paid)* | **Cloudflare D1 / Postgres** (catalog metadata, search, creator profiles, versions, licenses) + **Cloudflare R2** (immutable compiled `v1.json` artifacts) + **Publish Gate Worker**. | Compiled **once** on publish via `packages/core`; downloads serve pre-compiled immutable JSON straight from edge-cached R2 (zero runtime compile CPU on popular packs). | Scales to 100k+ packs with sub-15ms edge reads — **Wave 3 Marketplace**. |

### 4.1 Request Routing & Publish Gate Flow (`r.satisium.com`)

```mermaid
flowchart LR
  subgraph CLIENTS["Clients &amp; Agents"]
    SHAD["npx shadcn@latest add<br/>(CLI &amp; MCP Server)"]
    STUDIO_C["Browser Authoring Studios<br/>(Color • Type • Motion • Mixer)"]
    PRO_CI["Private Pro Repo CI"]
  end

  subgraph ROUTER["r.satisium.com Edge Router"]
    R1["/* &amp; /presets/*<br/>Gear 1 Static Pages"]
    R2["/s/&lt;hash&gt;.json<br/>Stateless Hash Worker"]
    R3["POST /publish<br/>Publish Gate Worker"]
    R4["/m/* &amp; /pro/*<br/>Catalog &amp; Auth Worker"]
  end

  subgraph DATA["Edge Caches &amp; Persistence"]
    CDN["Cloudflare Edge Cache<br/>(Immutable Hit = 0 Worker CPU)"]
    CORE_E["Bundled packages/core<br/>(Validate + Compile Pure JSON)"]
    R2_B[("Cloudflare R2<br/>Immutable v1.json Artifacts<br/>(Public + Private Buckets)")]
    D1_DB[("D1 / Postgres<br/>Metadata, Search, Versions,<br/>Bearer Licenses")]
  end

  SHAD -->|"public sockets &amp; presets"| R1
  SHAD -->|"Studio snapshot URL"| R2
  SHAD -->|"Marketplace / Pro Bearer"| R4

  STUDIO_C -->|"1-click share hash"| R2
  STUDIO_C -->|"submit pure preset.json"| R3
  PRO_CI -->|"publish commercial pack"| R3

  R2 <--> CDN
  R2 -->|"cache miss (&lt;5ms)"| CORE_E
  R3 -->|"1. conformance gate"| CORE_E
  CORE_E -->|"2. write immutable v1.json"| R2_B
  R3 -->|"3. index &amp; badge"| D1_DB

  R4 -->|"verify Bearer (if /pro)"| D1_DB
  R4 -->|"stream pre-compiled JSON"| R2_B
  R4 <--> CDN

  classDef client fill:#261a12,stroke:#fb923c,stroke-width:1.5px,color:#f8fafc
  classDef route fill:#0f241f,stroke:#34d399,stroke-width:1.5px,color:#f8fafc
  classDef data fill:#0b1f2a,stroke:#38bdf8,stroke-width:1.5px,color:#f8fafc

  class SHAD,STUDIO_C,PRO_CI client
  class R1,R2,R3,R4 route
  class CDN,CORE_E,R2_B,D1_DB data

```

### 4.2 Consumer Multi-Namespace Registration (`components.json`)

Developers configure only the namespaces they use—keeping public MIT installs completely keyless while enabling native Bearer authentication for licensed packs:

```json
{
  "registries": {
    "@satisium": "https://r.satisium.com/{name}.json",
    "@satisium-market": "https://r.satisium.com/m/{name}.json",
    "@satisium-pro": {
      "url": "https://r.satisium.com/pro/{name}.json",
      "headers": {
        "Authorization": "Bearer ${SATISIUM_LICENSE_KEY}"
      }
    }
  }
}

```

---

## 5. Browser Authoring Studios & Complex Marketplace Architecture

### 5.1 Studio Compilation Contract, `apps/web` & the Two-Hat Isolation Rule

`satisium/design-system` houses `apps/web` (the flagship web UI combining Docs/Playground + **System Composer** across Color, Type, Motion & Surface + **Marketplace Hub**), while the independent **Specialist Studios** (`color`, `type`/`typeset`, `motion`) live in their own lightweight product repositories. Both `apps/web` and the Specialist Studios import `@satisium/design-core` directly (never copy-pasting compiler code) and strictly enforce the **Two-Hat Isolation Rule**:

* **Hat 1 (App Shell):** The navigation, sidebars, chrome, and page frame of `apps/web` and each Specialist Studio are styled exclusively by **Satisium Org's detached compiled output** (`Org Base → Group Extensions → Repo Extensions` installed as self-contained `src/styles/*` files), with zero coupling back to `packages/core`.
* **Hat 2 (Interactive Preview Canvas):** The live playground, System Composer canvas, and Studio preview subtrees import `@satisium/design-core` inside an isolated subtree (`data-color-scope`, `data-type-scope`, `data-motion-scope` / scoped stylesheet or sandboxed frame) to invoke `compileColor()` / `compileType()` / `compileMotion()` synchronously at 120fps and render user or Marketplace configs live—without ever bleeding into the host app shell.
* **Three Universal Export Paths:**
1. **Direct Copy / ZIP Download:** Writes exact unbranded `*.config.ts` + `*.generated.*` + `*.contract.json` files locally.
2. **One-Click CLI Snapshot:** Compresses the pure JSON config into a URL-safe hash pointing to `https://r.satisium.com/s/<hash>.json` (0 DB rows).
3. **Marketplace Publish / Remix:** Submits pure declarative `preset.json` to the Publish Gate Worker with remix attribution metadata.



### 5.2 Atomic Composition Data Model

Inside the Marketplace database (D1/Postgres), a **Full System Pack** is never stored as a giant monolithic blob—it is a lightweight composition manifest referencing four atomic socket presets:

```json
{
  "slug": "atelier-warm",
  "version": "1.2.0",
  "type": "full-system-pack",
  "sockets": {
    "color": "color-obsidian-warm@1.1.0",
    "type": "type-editorial-serif@1.0.0",
    "motion": "motion-apple-fluid@1.0.0",
    "surface": "surface-soft-8px@1.0.0"
  },
  "badges": ["shadcn-ready", "4-modes", "wcag-aaa", "reduced-motion-safe", "0kb-js"]
}

```

This single model natively supports browsing and installing standalone Color themes, standalone Motion packs, and complete 4-layer Full System Packs—while letting any user open a pack in the Studio, swap Creator A's Color socket with Creator B's Typography socket, and install or publish the remix immediately.

### 5.3 Five Non-Negotiable Marketplace Guardrails

1. **Strict Pure-Data Submissions (Zero Arbitrary User Code):** Creators submit strictly schema-validated declarative JSON (`color.preset.json`, `type.preset.json`, `motion.preset.json`, `surface.preset.json`). Only trusted `packages/core` running inside the Publish Gate Worker emits CSS, TS, and JSON artifacts—eliminating supply-chain XSS, CSS injection, and malicious script execution across every user install.
2. **Automated Conformance Gate & Machine-Verified Badges:** The Publish Gate Worker rejects any submission with cyclic aliases, invalid `oklch()` syntax, missing `standard` floor tokens, WCAG 1.4.4 violations, or non-compositor motion rules. Marketplace badges (`shadcn-ready`, `4 Modes`, `WCAG AA/AAA`, `0 KB JS`, `Reduced-Motion Safe`) are computed automatically by `packages/core` rather than self-reported.
3. **Immutable Versioned Artifacts (`slug@1.0.0`, `slug@1.1.0`):** Compiled JSON files written to R2 are immutable. Creator updates publish a new semver artifact and advance a `latest` pointer—protecting teams who pin versions in CI or client handoffs from silent visual regressions.
4. **Non-Destructive Hot-Swaps Across Presets:** Because every Marketplace pack conforms to the shared semantic floor (`standard: "shadcn"` default for Marketplace listings) and emits decoupled CSS/TS contracts, users hot-swap between any two packs with **zero edits to component JSX**.
5. **Font Licensing Boundary:** Marketplace typography packs may reference Google Fonts (`hostVar` / `registry:font`), open-source OFL fonts, or declare commercial foundry fonts strictly as `"Bring Your Own License"` slots with pre-calibrated fallback metrics—never hosting or redistributing proprietary `.woff2` binaries illegally.

---

## 6. `@satisium` Ecosystem Integration & Open-Core Infrastructure Model

### 6.1 Organization Repository & Domain Topology

| `@satisium` Repository | Visibility / License | Primary Domain / Output | Architectural Role & Touch Policy |
| --- | --- | --- | --- |
| **`satisium/design-system`** *(New)* | Public (MIT) | `https://r.satisium.com` + `@satisium/design-core` + optional `satisium` CLI + `apps/web` | Independent public/commercial product (`packages/{core,checker,presets,registry,cli}` + `apps/web` [Docs/Playground + System Composer + Marketplace Hub] + `fixtures/`). **Active build target.** |
| **`satisium-org`** | Private | Org Governance (`ontology.json`, `DECISIONS.md`) + Satisium Org detached design config (`Org Base → Group Extensions → Repo Extensions`) | Registers `satisium/design-system` + `https://r.satisium.com` and supplies Satisium Org's own detached compiled output to org apps. |
| **`.github`** | Public | Shared CI/CD (`ci.yml@v1`, `deploy-pages.yml@v1`) | Reused directly by `satisium/design-system` for CI and Gear 1 Cloudflare Pages Direct Upload. |
| **`ui`** | Public (MIT + Pro) | `https://ui.satisium.com` (`/r/<component>.json`) | Animated React/Next.js UI components (49 primitives / 127 registry items). Unchanged during engine build; **Upgrade Target #1** onto Satisium Org's detached output (hardens `npx satisium adopt` codemod). |
| **`ease`** | Public (MIT) | `https://ease.satisium.com` | Standalone Cubic-Bézier & Spring ODE curve tool (holds zero motion token architecture). **Upgrade Target #2** onto Satisium Org's detached output after `ui`. |
| **`satisium-core`** & **`satisium-modules`** | Public / Private | Internal App Factory & Starter Templates | Aligns onto Satisium Org's detached output after `ui` and `ease` prove the migration, without coupling `packages/core` internals into templates. |
| **`satisium-assets`** | Public (Mixed: `brand/` ARR, demo media MIT) | `https://assets.satisium.com` | Single-origin static media & demo OFL font CDN. |
| **Specialist Studios & Private Pro Catalog** *(Future)* | Public / Private Product | `color.satisium.com`, `typeset.satisium.com`, `motion.satisium.com`, `https://r.satisium.com/pro/*` | Independent Specialist Studio repos wearing Hat 1 (Org detached CSS) + Hat 2 (`@satisium/design-core` isolated canvas), plus private Pro pack catalog isolated from public MIT `satisium/design-system`. |

### 6.2 Consumer #1 Boundary & 3-Wave Open-Core Sustainability

* **Detached Consumer #1 Boundary:** Satisium's own web apps (`apps/web`, `ui`, `ease`, and Specialist Studios) consume **detached, self-contained output files** compiled from Satisium Org's own configuration (`Org Base → Group Extensions → Repo Extensions`—*Quiet Precision* palette, fonts, and `allowBlackWhiteScrims: false`) with zero tie back to `satisium/design-system`. Meanwhile, `apps/web` and the Specialist Studios isolate `@satisium/design-core` strictly inside their Hat 2 interactive preview canvas.
* **3-Wave Monetization Alignment:**
1. **Wave 1 (MIT Wedges → `UI Pro` LTD):** Public `satisium/design-system`, `/guard.json` AI anti-drift wedge for `shadcn` devs, `ease`, and free `ui` primitives drive organic developer trust and convert into `UI Pro` one-time Lifetime Deals via a zero-upfront Merchant of Record.
2. **Wave 2 (First-Party Pro Storefront):** Curated private Full System Packs served over `https://r.satisium.com/pro/*` (Bearer Auth Worker + R2) + All-Access Pass LTD.
3. **Wave 3 (Open Creator Marketplace & Collaborative SaaS):** D1 + R2 + Publish Gate Worker powering third-party creators, remixing, and recurring cloud workspace tiers via the **Marketplace Hub inside `apps/web`**.


* **Zero Ad Networks & ₹0 Infrastructure Discipline:** Programmatic display/third-party ad networks are permanently excluded. Gear 1 Cloudflare Pages Direct Upload (`0/500` build quota, unlimited static bandwidth) handles all public static registries and client-side Studios; Gear 2 Workers activate strictly for stateless `/s/*` edge caching and authenticated commercial endpoints.

---

## 7. Locked Platform Invariants

| Dimension | v1.0 Platform Guarantee |
| --- | --- |
| **Repository & Package Boundary** | Single Public MIT workspace `satisium/design-system` (`packages/{core,checker,presets,registry,cli}` + `apps/web` + `fixtures/` + `docs/`). `packages/core` passes strict browser-target bundle checks with zero Node/React polyfills. |
| **Product vs. Org & Two-Hat Isolation** | `satisium/design-system` is an independent product (not an org token store). All Satisium consumers—including `apps/web` and Specialist Studios—use Satisium Org's detached outputs for Hat 1 (App Shell) and isolate `@satisium/design-core` strictly inside Hat 2 (Interactive Preview Canvas). |
| **Zero-Lock-In Consumer Output** | 100% unbranded, detached consumer files (`ui-port`, `neutral`, `scripts/check-design-contract.mjs`, optional `scripts/design-build.mjs`, `*.contract.json`), 0 runtime npm dependencies, dual Static-Only and Local Authoring modes. |
| **Native `shadcn` + Thin Optional CLI** | `npx shadcn@latest add` is the primary install path (including 10-second `/guard.json` anti-drift wedge); optional `npx satisium` CLI adds strictly non-`shadcn` `init`, host `globals.css`/`package.json` wiring, atomic `build`/`dev`, and `adopt` codemod. |
| **4-Tier `https://r.satisium.com` Registry** | Tier 1 Gear 1 Static CF Pages (₹0, unlimited bandwidth) → Tier 2 Stateless `/s/<hash>.json` Worker (₹0, 0 DB, immutable edge cache) → Tier 3 Private R2 + Bearer `/pro/*` → Tier 4 D1 + R2 + Publish Gate `/m/*`. |
| **Studio & Marketplace Safety** | Studios and `apps/web` import `@satisium/design-core` directly in Hat 2 (zero copy drift); Marketplace accepts **pure declarative JSON only** (zero arbitrary user code), validates and grades via `packages/core`, stores immutable semver artifacts in R2, composes Full Packs from 4 atomic sockets, and enforces clean font-licensing boundaries. |

---

