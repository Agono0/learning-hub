/**
 * Migration 540: `collab_ops.actor_id` exists after the registry runs, and the op writer fills it
 * (spec 09 COL-010 rule 5 - every applied remote operation updates its activity entry, and an activity
 * entry needs a person; the op row's replica id is a browser, not a person).
 *
 * The file-and-entry rule is why this test exists at all: a migration that is imported, ordered and
 * creates nothing is the failure the billing tables shipped, one layer in. Here the effect is a column
 * rather than a table, so the assertion reads `table_info` after the real runner has run.
 */
import { describe, expect, it } from 'vitest'
import Database from 'better-sqlite3'
import { ensureSchemaTables } from '../src/schema-ddl'
import { MIGRATIONS, runMigrations } from '../src/migrations'
import { setDb, type RawSqliteHandle, type LearningHubDB } from '../src/index'
import { drizzle } from 'drizzle-orm/better-sqlite3'
import * as schema from '../src/schema'
import { appendOps, listOpsSince } from '../src/repos/collab-ops'

function migratedDb(): { db: LearningHubDB; raw: RawSqliteHandle } {
  const sqlite = new Database(':memory:')
  const raw = sqlite as unknown as RawSqliteHandle
  ensureSchemaTables(raw)
  runMigrations(raw, MIGRATIONS)
  const db = drizzle(sqlite, { schema }) as unknown as LearningHubDB
  setDb(db)
  return { db, raw }
}

const columns = (raw: RawSqliteHandle, table: string) =>
  (raw.pragma(`table_info(${table})`) as { name: string }[]).map((c) => c.name)

describe('migration 540, the actor on a collaboration op', () => {
  it('is registered and adds the column when the registry runs', () => {
    expect(MIGRATIONS.some((m) => m.id === 540)).toBe(true)
    const { raw } = migratedDb()
    expect(columns(raw, 'collab_ops')).toContain('actor_id')
  })

  it('keeps the actor the writer was given, and reads it back with the op', () => {
    const { db } = migratedDb()
    appendOps(
      'page-1',
      [{ opKey: 'op-1', replica: 'browser-a', opJson: '{"kind":"insert"}', actorId: 'user-9' }],
      { db },
    )
    const rows = listOpsSince('page-1', 0, 10, { db })
    expect(rows).toHaveLength(1)
    expect(rows[0]!.actorId).toBe('user-9')
  })

  it('reads an op written before the column as an unknown actor rather than guessing one', () => {
    const { db, raw } = migratedDb()
    // The shape an existing database has: a row with no actor.
    raw
      .prepare(
        'INSERT INTO "collab_ops" ("page_id","op_key","replica","op_json","created_at") VALUES (?,?,?,?,?)',
      )
      .run('page-2', 'op-old', 'browser-b', '{}', 1)
    const rows = listOpsSince('page-2', 0, 10, { db })
    expect(rows[0]!.actorId).toBeNull()
  })
})
