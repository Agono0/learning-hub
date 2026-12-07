/**
 * A database that needs migrating, opened through the client alone, must fail loudly.
 *
 * The client no longer imports the migration list - 462 modules that a program wanting only the
 * database handle should not pay for (#6630). A consumer that imports `@learning-hub/db/client`
 * alone therefore opens a database nothing has registered migrations for, and the one outcome this
 * must never produce is a schema-less database that reads as an empty account. The guard fires only
 * when the schema stamp does not match, so a database already at the current stamp is unaffected;
 * `client-migrations-registration.test.ts` covers that path through the package entry point.
 *
 * This file must never import the package entry point, because that is what registers the list.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, it } from 'vitest'

it('throws the registry error rather than opening a schema-less database', async () => {
  const client = await import('../src/client')
  const path = join(mkdtempSync(join(tmpdir(), 'lh-no-registry-')), 'db.db')

  expect(client.registeredMigrations()).toBeUndefined()
  await expect(client.initDb({ path })).rejects.toThrow(/no migration registry is registered/)
  // The sentence has to say what to do, or the reader is left with a database that will not open.
  await expect(client.initDb({ path })).rejects.toThrow(/@learning-hub\/db\/migrations/)
})
