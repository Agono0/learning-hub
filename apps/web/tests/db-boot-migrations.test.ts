/**
 * The boot paths that open a database, and the registration each one needs.
 *
 * `lib/db.ts` is the Node server's whole database module: it re-exports the lazy `db` proxy from
 * `@learning-hub/db/client`, which migrates a fresh database on its first property access.
 * `client.ts` no longer imports the migration list (#6635), so registration has to happen on the
 * boot path - `src/instrumentation-node.ts` for the server, `src/hub/worker.ts` for the browser hub.
 *
 * The first two cases import ONLY `lib/db.ts`, with no package entry point and no
 * `registerMigrations`: an entry-point import here would register the list itself and hide exactly
 * the failure a first deploy to an empty database would hit.
 */
import { mkdtempSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, it } from 'vitest'

const freshPath = (tag: string) => join(mkdtempSync(join(tmpdir(), `lh-boot-${tag}-`)), 'db.db')
const source = (rel: string) => readFileSync(new URL(rel, import.meta.url), 'utf8')

it('lib/db.ts alone cannot migrate a fresh database, and says why', async () => {
  process.env.LEARNING_HUB_DB = freshPath('bare')
  const { db } = await import('../src/lib/db')
  expect(() => db.$client).toThrow(/no migration registry is registered/)
})

it('after the boot registration, lib/db.ts migrates a fresh database', async () => {
  // The same import `instrumentation-node.ts` performs, ahead of every request in production.
  await import('@learning-hub/db/migrations')
  process.env.LEARNING_HUB_DB = freshPath('registered')
  const { db } = await import('../src/lib/db')
  const row = db.$client.prepare('SELECT count(*) AS applied FROM schema_migrations').get() as {
    applied: number
  }
  expect(row.applied).toBeGreaterThan(0)
})

it('the Node boot path registers the migration list', () => {
  expect(source('../src/instrumentation-node.ts')).toContain(
    "import('@learning-hub/db/migrations')",
  )
})

it('the browser hub worker registers the migration list', () => {
  expect(source('../src/hub/worker.ts')).toContain("import '@learning-hub/db/migrations'")
})
