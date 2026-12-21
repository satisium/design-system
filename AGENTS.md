# AGENTS.md — `satisium/design-system`

Monorepo for Satisium design tokens, registry, and CLI (`pnpm@10.12.4`, Node.js `>=22`).

## Commands

- `pnpm install` — Install workspace dependencies.
- `pnpm lint && pnpm typecheck && pnpm test && pnpm build` — Standard CI verification.
- `pnpm registry:validate && pnpm registry:build` — Validate and build `@satisium/design-registry`.
- `pnpm format:check` — Verify Prettier formatting.

## Org Git & Release Rule

- Branch off `main` (`feat/`, `fix/`, `chore/`, `docs/`, `refactor/`). Never commit or push directly to `main`.
- Use Conventional PR titles (`feat:`, `fix:`, `chore:`, `docs:`, `refactor:`, `!:`), squash-only merges (`PR_TITLE`, blank body), and automatic branch deletion.

## AI Session & Issue-Linkage Protocol

- **PR Issue Linkage (CI-enforced):** Every PR body must include `Closes #N`, `Fixes #N`, or `Refs #N` (or apply the `no-issue` label for standalone maintenance).
- **Model / Effort Gate:** Before each new slice, recommend switching thinking effort (`Low` for git/docs/verification, `Medium` for bounded refactors, `High` for architecture/debugging).
- **Session Receipt:** After merging a slice, print a 5-line receipt: Merged PR, Key Changes, Verification, Next Step, and Recommended Effort.
