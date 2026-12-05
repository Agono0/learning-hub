/**
 * Root vitest config: the projects a run started from the repository root belongs to.
 *
 * Without this file a root-level `npx vitest run <file>` uses no package config at all, so a
 * package's `setupFiles` never load. For `packages/core` that means the i18n catalog registry
 * stays at `EN_CORE` plus the eager lanes and every non-eager key resolves to itself: eight
 * tests that pass in the package fail from the root, and the failures are phantoms (#3809).
 *
 * Only `packages/*` are projects. Each app's own config sets its own root and aliases, and a
 * root-level run of an app test needs that directory as its cwd - which is also how the web
 * suite is run in CI (`bun run --filter @learning-hub/web test:dom`). Apps are left out rather
 * than half-configured here; a root-level run of an app test finds no project and says so,
 * instead of running it without its setup.
 */
import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    projects: ['packages/*'],
  },
})
