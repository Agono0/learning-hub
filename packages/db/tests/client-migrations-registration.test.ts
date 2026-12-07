/**
 * The registry is what makes a fresh database work, and it is consulted only when a database needs
 * work. Both halves matter: the guard in `client-migrations-unregistered.test.ts` is only safe if
 * the ordinary path - the package entry point - still migrates, and if a database that is already at
 * the current stamp opens without going near the registry.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, it } from 'vitest'

import { initDb, registerMigrations, registeredMigrations, setDb } from '../src/client'
// The package entry point, imported for its side effect: this is the import every existing consumer
// already makes, and it is what registers the migration list.
import '../src/index'

const freshPath = (tag: string) => join(mkdtempSync(join(tmpdir(), `lh-${tag}-`)), 'db.db')

it('the package entry point registers the migration list', () => {
  expect(registeredMigrations()).toBeDefined()
})

it('migrates a fresh database', async () => {
  const instance = await initDb({ path: freshPath('registry') })
  const row = instance.$client
    .prepare('SELECT count(*) AS applied FROM schema_migrations')
    .get() as { applied: number }
  expect(row.applied).toBeGreaterThan(0)
})

it('does not consult the registry when the database is already at the current stamp', async () => {
  const path = freshPath('stamp')
  const real = registeredMigrations()
  expect(real).toBeDefined()
  let calls = 0
  registerMigrations({
    apply: (sqlite) => {
      calls += 1
      real?.apply(sqlite)
    },
  })
  try {
    const first = await initDb({ path })
    expect(calls).toBe(1)
    // Drop the option cache so the same file is opened again rather than returned.
    setDb(first)
    const second = await initDb({ path })
    expect(second).toBeTruthy()
    expect(calls).toBe(1)
  } finally {
    if (real) registerMigrations(real)
  }
})
