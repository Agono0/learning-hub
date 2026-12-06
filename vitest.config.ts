/**
 * A root `vitest run` loads the web project's harness.
 *
 * Typed at the repo root, `npx vitest run apps/web/tests/nav-i18n.test.ts` used to discover the web
 * tests with no config at all - no `@/` alias, no `@learning-hub/core` alias, and no
 * `tests/setup/i18n-catalogs.ts`. The suite then asked "is this key translated" against an empty
 * catalog and failed for a reason that had nothing to do with what it tests, and the same missing
 * aliases broke files that import `@/server/*`.
 *
 * This points the root at the web project, which carries the aliases, the setup file and the
 * projects split. It changes nothing for CI or for `npm test`: those run the runner inside the
 * workspace (`scripts/verify-changed.mjs` spawns it with `cwd` set to the workspace directory),
 * where `apps/web/vitest.config.ts` is already the config.
 */
import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    projects: ['apps/web', 'packages/core'],
  },
})
