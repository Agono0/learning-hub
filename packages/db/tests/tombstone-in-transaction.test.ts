/**
 * A deletion tombstone written inside a transaction has to reach the transaction's connection
 * (spec 26 LSYN-006/LSYN-020): the tombstone is what stops another device resurrecting the row, so a
 * tombstone that never lands is a deletion that quietly comes back on the next sync.
 *
 * The handle a repo passes down is a database or a transaction, and drizzle attaches `$client` only to
 * the database instance. Read from a transaction, that property is undefined, the raw prepare throws,
 * and `pendingTombstone` returns its no-op: the row is deleted and no tombstone is written, with
 * nothing raised. This drives the real path - a row, a delete and the tombstone commit, all inside
 * `withTransaction` - and reads the tombstone table afterwards.
 */
import { describe, expect, it } from 'vitest'
import Database from 'better-sqlite3'
import { drizzle } from 'drizzle-orm/better-sqlite3'
import { eq } from 'drizzle-orm'
import * as schema from '../src/schema'
import { canvases } from '../src/schema'
import { ensureSchemaIndexes, ensureSchemaTables } from '../src/schema-ddl'
import { MIGRATIONS, runMigrations } from '../src/migrations'
import { setDb, type RawSqliteHandle, type LearningHubDB } from '../src/index'
import { withTransaction } from '../src/transaction'
import { pendingTombstone } from '../src/sync'
import { createCanvas } from '../src/repos/canvas'

function freshDb(): LearningHubDB {
  const sqlite = new Database(':memory:')
  const raw = sqlite as unknown as RawSqliteHandle
  ensureSchemaTables(raw)
  runMigrations(raw, MIGRATIONS)
  ensureSchemaIndexes(raw)
  const db = drizzle(sqlite, { schema }) as unknown as LearningHubDB
  setDb(db)
  return db
}

function tombstones(db: LearningHubDB): { table_name: string; record_key: string }[] {
  return db.$client
    .prepare('SELECT table_name, record_key FROM "sync_tombstones" ORDER BY id')
    .all() as { table_name: string; record_key: string }[]
}

describe('a tombstone written inside a transaction', () => {
  it('lands on the transaction connection and survives the commit', () => {
    const db = freshDb()
    const canvas = createCanvas({ title: 'Draft board', scope: 'free' }, { db })

    withTransaction((tx) => {
      // Same shape as the repos: capture the key while the row is still there, delete, then commit.
      const commit = pendingTombstone('canvases', canvas.id, tx)
      tx.delete(canvases).where(eq(canvases.id, canvas.id)).run()
      commit()
    }, db)

    expect(db.$client.prepare('SELECT count(*) AS c FROM "canvases"').get()).toEqual({ c: 0 })
    expect(tombstones(db)).toEqual([
      { table_name: 'canvases', record_key: 'title:Draft board:scope:free:sid:' },
    ])
  })

  it('still records the tombstone when the handle is the database itself', () => {
    const db = freshDb()
    const canvas = createCanvas({ title: 'Plain board', scope: 'free' }, { db })

    const commit = pendingTombstone('canvases', canvas.id, db)
    db.delete(canvases).where(eq(canvases.id, canvas.id)).run()
    commit()

    expect(tombstones(db)).toEqual([
      { table_name: 'canvases', record_key: 'title:Plain board:scope:free:sid:' },
    ])
  })
})
