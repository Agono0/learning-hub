/**
 * Three devices, pairwise sessions only (spec 26 LSYN-020 acceptance, over the existing
 * `mergeBackup` engine through the session merge binding).
 *
 * Convergence must come from the merge being idempotent, not from a broadcast, so the group has to
 * settle after one round and stay settled after another. A quote edited on one device has to reach
 * the others as the same row, not as a second row beside the old one.
 */
import { describe, expect, it } from 'vitest'
import Database from 'better-sqlite3'
import { drizzle } from 'drizzle-orm/better-sqlite3'
import { applyRemoteChangeSet } from '@learning-hub/core'
import * as schema from '../src/schema'
import { ensureSchemaIndexes, ensureSchemaTables } from '../src/schema-ddl'
import { MIGRATIONS, runMigrations } from '../src/migrations'
import { setDb, createQuote, type RawSqliteHandle } from '../src/index'
import { backupAll } from '../src/backup'
import { createMergeBackupExecutor } from '../src/local-sync-merge'

type Device = { sqlite: Database.Database; raw: RawSqliteHandle; db: ReturnType<typeof drizzle> }

function device(): Device {
  const sqlite = new Database(':memory:')
  const raw = sqlite as unknown as RawSqliteHandle
  ensureSchemaTables(raw)
  runMigrations(raw, MIGRATIONS)
  ensureSchemaIndexes(raw)
  const db = drizzle(sqlite, { schema })
  return { sqlite, raw, db }
}

/** One pairwise session: the source's whole backup is applied to the target. */
async function sync(from: Device, to: Device) {
  return applyRemoteChangeSet(createMergeBackupExecutor(to.raw), backupAll(from.raw))
}

const quoteTexts = (d: Device) =>
  (d.sqlite.prepare('SELECT text FROM "quotes" ORDER BY text').all() as { text: string }[]).map(
    (row) => row.text,
  )

/** Six pairwise sessions: A to B, B to A, B to C, C to B, A to C, C to A. */
async function round(a: Device, b: Device, c: Device) {
  await sync(a, b)
  await sync(b, a)
  await sync(b, c)
  await sync(c, b)
  await sync(a, c)
  await sync(c, a)
}

function threeDevices() {
  const a = device()
  const b = device()
  const c = device()
  setDb(a.db)
  createQuote({ text: 'Alpha note', author: 'A' })
  setDb(b.db)
  createQuote({ text: 'Bravo note', author: 'B' })
  setDb(c.db)
  createQuote({ text: 'Charlie note', author: 'C' })
  return { a, b, c }
}

describe('three devices, pairwise sessions only', () => {
  it('converge on the same content', async () => {
    const { a, b, c } = threeDevices()

    await round(a, b, c)

    const expected = ['Alpha note', 'Bravo note', 'Charlie note']
    expect(quoteTexts(a)).toEqual(expected)
    expect(quoteTexts(b)).toEqual(expected)
    expect(quoteTexts(c)).toEqual(expected)
  })

  it('stay converged after a second round, because the merge is idempotent', async () => {
    const { a, b, c } = threeDevices()

    await round(a, b, c)
    const settled = { a: quoteTexts(a), b: quoteTexts(b), c: quoteTexts(c) }

    await round(a, b, c)

    expect({ a: quoteTexts(a), b: quoteTexts(b), c: quoteTexts(c) }).toEqual(settled)
  })

  it('carry an edit made on one device to the others as the same row', async () => {
    const { a, b, c } = threeDevices()

    await round(a, b, c)

    setDb(a.db)
    a.sqlite
      .prepare('UPDATE "quotes" SET text = ? WHERE text = ?')
      .run('Alpha note, edited', 'Alpha note')

    await round(a, b, c)

    const expected = ['Alpha note, edited', 'Bravo note', 'Charlie note']
    expect(quoteTexts(a)).toEqual(expected)
    expect(quoteTexts(b)).toEqual(expected)
    expect(quoteTexts(c)).toEqual(expected)
  })
})
