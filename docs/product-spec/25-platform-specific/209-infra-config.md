# Platform: infra and config (root error page, drizzle config, playwright config, cli shebang, postcss config)

Grounded in `apps/web/app/global-error.tsx`, `packages/db/drizzle.config.ts`, `apps/web/playwright.config.ts`, `apps/cli/scripts/ensure-shebang.mjs`, and `apps/web/postcss.config.mjs` (read this session).

### PLAT-1456 Root error page contract

- **What it does:** global-error.tsx (41 lines) is the root error boundary that replaces the whole document when even the root layout throws.
- **Repo placement:** `apps/web/app/global-error.tsx`.
- **Rules:**
  - Renders its own `html` and `body` and re-imports the global stylesheet, because the root layout's `html className="dark"` is gone at this point, per the header.
  - Receives the error (with optional digest) and a `reset` callback for retry.
- **Acceptance:**
  - [ ] A root-layout throw renders this page with working styles.
  - [ ] The retry control calls `reset`.
- **Baseline:** [x] Implemented: `apps/web/app/global-error.tsx` shipped.
- **Dependencies:** globals.css; lucide-react icons.
- **Notes:** Distinct from GlobalErrorBoundary (PLAT-1420), which sits inside the layout.

### PLAT-1457 Drizzle config contract

- **What it does:** drizzle.config.ts (11 lines) is the drizzle-kit configuration for the db package.
- **Repo placement:** `packages/db/drizzle.config.ts`.
- **Rules:**
  - Dialect sqlite; schema at `./src/schema.ts`; migrations output to `./drizzle`.
  - The database URL resolves through `resolveDbPath()` from `./src/paths`, never a hard-coded path.
- **Acceptance:**
  - [ ] drizzle-kit commands run against the resolved db path.
- **Baseline:** [x] Implemented: `packages/db/drizzle.config.ts` shipped.
- **Dependencies:** drizzle-kit; `packages/db/src/paths`.
- **Notes:** Migration files themselves are covered in the DISC-848..885 series.

### PLAT-1458 Playwright config contract

- **What it does:** playwright.config.ts (39 lines) configures the browser-level smoke suite.
- **Repo placement:** `apps/web/playwright.config.ts`.
- **Rules:**
  - Drives real Chromium against `next dev` booted on an isolated DB clone (see `tests/ui/setup/with-test-server.mjs`), complementing the API, CLI, and MCP e2e tiers in `tests/e2e/`.
  - One worker with `fullyParallel: false`: the suite shares one server and DB clone, so tests run in order and specs inside one file stay on one shard.
  - Sharding (`--shard=1/3`) boots each shard on its own port (`UI_SMOKE_PORT` 3100, 3101, 3102) and DB clone, so shards never share state; per-test timeout is 60 seconds.
  - Run with `npm run test:ui` from apps/web.
- **Acceptance:**
  - [ ] The suite boots its own server on an isolated DB clone.
  - [ ] Parallel shards never share state.
- **Baseline:** [x] Implemented: `apps/web/playwright.config.ts` shipped.
- **Dependencies:** `@playwright/test`; `tests/ui/setup/with-test-server.mjs`.
- **Notes:** Isolation rules come from the header comments.

### PLAT-1459 CLI shebang step contract

- **What it does:** ensure-shebang.mjs (16 lines) ensures the emitted CLI entry point carries the `#!/usr/bin/env node` shebang required by the `bin` field on Unix.
- **Repo placement:** `apps/cli/scripts/ensure-shebang.mjs`.
- **Rules:**
  - tsc preserves a shebang present in source, but `apps/cli/src/index.ts` starts with a JSDoc comment, so this step prepends the shebang to `dist/index.js` if and only if the output lacks it, per the header.
  - Idempotent: an existing shebang is preserved and reported.
- **Acceptance:**
  - [ ] A build without a shebang gets exactly one added.
  - [ ] Re-running never duplicates the shebang.
- **Baseline:** [x] Implemented: `apps/cli/scripts/ensure-shebang.mjs` shipped.
- **Dependencies:** node fs only.
- **Notes:** Build-step script, not shipped runtime code.

### PLAT-1460 Postcss config contract

- **What it does:** postcss.config.mjs (5 lines) wires Tailwind into the web app's PostCSS pipeline.
- **Repo placement:** `apps/web/postcss.config.mjs`.
- **Rules:**
  - The single plugin is `@tailwindcss/postcss`.
- **Acceptance:**
  - [ ] Tailwind utilities compile through PostCSS.
- **Baseline:** [x] Implemented: `apps/web/postcss.config.mjs` shipped.
- **Dependencies:** `@tailwindcss/postcss`.
- **Cross-references:** DISC-1302 is a duplicate entry for the same subject under a spelling variant (this entry is canonical, recorded in the duplicate-reconciliation pass).
- **Notes:** Theme tokens it compiles live in globals.css (see PLAT-1425).
