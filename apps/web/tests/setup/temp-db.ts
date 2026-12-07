/**
 * Every web test that reaches a route gets a database that opens.
 *
 * The server registers the migration list on its boot path (`src/instrumentation-node.ts` imports
 * `@learning-hub/db/migrations` before the first request). A test that imports a handler directly
 * never runs that path, so `getDb()` found no registry, refused the open, and the refusal came back
 * through `withRoute` as a 500 with `resultCode: unknown_error`. Two suites read that 500 as the
 * route failing and reported routes as broken that were never reached: `every-route-requires-a-
 * principal` failed on every route it called, and `routes-smoke` could not run at all (#6865).
 *
 * So the harness does what the boot path does, once per test file: register the list, open a fresh
 * database in a temporary directory, and remove the directory afterwards. A suite that names its own
 * `LEARNING_HUB_DB` still wins, because it sets the variable after this file runs; it inherits the
 * registration, which is the part it could not do for itself.
 *
 * `tests/db-boot-migrations.test.ts` is the one suite that must run without this: its first case
 * asserts what a boot path that never registered does. It lives in the `boot` project, which has no
 * setup files.
 */
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll } from 'vitest'

const dir = mkdtempSync(join(tmpdir(), 'lh-test-db-'))
process.env.LEARNING_HUB_DB = process.env.LEARNING_HUB_DB ?? join(dir, 'test.db')

// The registration first, then the open: `getRawDb` is what needs it, and a failure here names the
// harness instead of arriving as a route's 500.
await import('@learning-hub/db/migrations')
const { getRawDb } = await import('@learning-hub/db')
getRawDb()

afterAll(() => {
  rmSync(dir, { recursive: true, force: true })
})
