/**
 * The page trash purge sweep, re-exported for the headless server (PGS-004 rule 5, #3844).
 *
 * The sweep itself moved to `packages/db/src/page-purge-runtime.ts` so the web host can start it
 * too: `apps/web` cannot import `@learning-hub/server`, and the bug was exactly that the web host
 * never started this sweep. Nothing about the server's wiring changed, so this file stays as the
 * path its call sites (`./index.ts`, the tests) already use.
 */
export * from '@learning-hub/db/page-purge-runtime'
