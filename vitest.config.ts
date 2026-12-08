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
 *
 * This file is the only root config vitest reads. Its own resolution tries
 * `vitest.config.ts` before `vitest.config.mjs`, so a second root config beside this one is
 * never loaded and a change written there does nothing - which is how a root-run fix once
 * landed and took no effect. Another project belongs in the list below, not in a sibling file.
 *
 * `passWithNoTests: false` is the refusal for a path this list does not reach. A path into a
 * package that is not a project here matches no project at all, collects no file, and used to
 * exit 0 looking exactly like a pass. With this line the run fails instead, and the fix for a
 * refused path is to run it from its own directory, where its own config is.
 */
import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    projects: ['apps/web', 'packages/core'],
    passWithNoTests: false,
  },
})
