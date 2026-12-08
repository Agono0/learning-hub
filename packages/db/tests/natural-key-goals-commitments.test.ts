/**
 * Natural keys for goals and commitments (spec 26 LSYN-006/LSYN-020).
 *
 * Both tables were keyed on columns they do not have: goals on `title` (its text column is
 * `wish`) and commitments on `pledge` plus `created_at` (it has `title` and `started_at`). Every
 * commitment therefore collapsed to the same literal key, and a goal's key never moved with an
 * edit, so an edited goal kept its twin's stale row on the other devices.
 *
 * Keys are derived locally from row content and never travel on the wire, so changing the formula
 * cannot duplicate rows. What does travel is `sync_tombstones`, which stores the key string: a
 * tombstone written by a device still on the old formula has to keep matching the new one, or a
 * deleted goal comes back on the next session. The legacy fallback tests below cover that.
 */
import { describe, expect, it } from 'vitest'
import Database from 'better-sqlite3'
import { drizzle } from 'drizzle-orm/better-sqlite3'
import { applyRemoteChangeSet } from '@learning-hub/core'
import * as schema from '../src/schema'
import { ensureSchemaIndexes, ensureSchemaTables } from '../src/schema-ddl'
import { MIGRATIONS, runMigrations } from '../src/migrations'
import { setDb, type LearningHubDB, type RawSqliteHandle } from '../src/index'
import { createGoal, updateGoal } from '../src/repos/goals'
import { createCommitment, updateCommitment } from '../src/repos/commitments'
import { recordDeletionTombstone } from '../src/repos/sync-meta'
import { backupAll } from '../src/backup'
import { createMergeBackupExecutor } from '../src/local-sync-merge'
import { computeRecordNaturalKey } from '../src/sync'
import { INSTALL_CONTENT_SCOPE } from '../src/repos/content-scope'

type Device = { sqlite: Database.Database; raw: RawSqliteHandle; db: LearningHubDB }

function device(): Device {
  const sqlite = new Database(':memory:')
  const raw = sqlite as unknown as RawSqliteHandle
  ensureSchemaTables(raw)
  runMigrations(raw, MIGRATIONS)
  ensureSchemaIndexes(raw)
  const db = drizzle(sqlite, { schema }) as unknown as LearningHubDB
  setDb(db)
  return { sqlite, raw, db }
}

function storedKey(db: LearningHubDB, table: string, id: number): string | null {
  const row = db.$client.prepare(`SELECT * FROM "${table}" WHERE id = ?`).get(id) as
    Record<string, unknown> | undefined
  return row ? computeRecordNaturalKey(table, row) : null
}

function tombstoneKeys(db: LearningHubDB, table: string): string[] {
  const rows = db.$client
    .prepare('SELECT record_key FROM "sync_tombstones" WHERE table_name = ?')
    .all(table) as { record_key: string }[]
  return rows.map((row) => row.record_key)
}

function count(db: LearningHubDB, table: string): number {
  return (db.$client.prepare(`SELECT count(*) AS n FROM "${table}"`).get() as { n: number }).n
}

/** One pairwise session: the source's whole backup is applied to the target. */
async function sync(from: Device, to: Device) {
  return applyRemoteChangeSet(createMergeBackupExecutor(to.raw), backupAll(from.raw))
}

const SAME_MS = '2026-12-01T10:00:00.000Z'

describe('goals natural key', () => {
  it('gives two goals created in the same millisecond different keys', () => {
    const d = device()
    const first = createGoal(INSTALL_CONTENT_SCOPE, { wish: 'Run a half marathon', createdAt: SAME_MS }, { db: d.db })
    const second = createGoal(INSTALL_CONTENT_SCOPE, { wish: 'Learn the oud', createdAt: SAME_MS }, { db: d.db })

    expect(storedKey(d.db, 'goals', first.id)).toBeTruthy()
    expect(storedKey(d.db, 'goals', first.id)).not.toBe(storedKey(d.db, 'goals', second.id))
  })

  it('tombstones the abandoned key when the wish is rewritten', () => {
    const d = device()
    const goal = createGoal(INSTALL_CONTENT_SCOPE, { wish: 'Run a half marathon', createdAt: SAME_MS }, { db: d.db })
    const oldKey = storedKey(d.db, 'goals', goal.id)

    updateGoal(goal.id, { wish: 'Run a full marathon' }, { db: d.db })

    expect(oldKey).toBeTruthy()
    expect(tombstoneKeys(d.db, 'goals')).toContain(oldKey)
    expect(storedKey(d.db, 'goals', goal.id)).not.toBe(oldKey)
  })

  it('leaves no tombstone when an edit does not touch the wish', () => {
    const d = device()
    const goal = createGoal(INSTALL_CONTENT_SCOPE, { wish: 'Run a half marathon', createdAt: SAME_MS }, { db: d.db })

    updateGoal(goal.id, { progressPct: 40 }, { db: d.db })

    expect(tombstoneKeys(d.db, 'goals')).toHaveLength(0)
  })
})

describe('commitments natural key', () => {
  it('gives two commitments different keys', () => {
    const d = device()
    const first = createCommitment(
      { title: 'Weekly review', metric: 'reviews', threshold: 3 },
      { db: d.db },
    )
    const second = createCommitment(
      { title: 'Weekly focus', metric: 'focus_minutes', threshold: 120 },
      { db: d.db },
    )

    expect(storedKey(d.db, 'commitments', first.id)).toBeTruthy()
    expect(storedKey(d.db, 'commitments', first.id)).not.toBe(
      storedKey(d.db, 'commitments', second.id),
    )
  })

  it('tombstones the abandoned key when the title is rewritten', () => {
    const d = device()
    const commitment = createCommitment(
      { title: 'Weekly review', metric: 'reviews', threshold: 3 },
      { db: d.db },
    )
    const oldKey = storedKey(d.db, 'commitments', commitment.id)

    updateCommitment(commitment.id, { title: 'Twice-weekly review' }, { db: d.db })

    expect(oldKey).toBeTruthy()
    expect(tombstoneKeys(d.db, 'commitments')).toContain(oldKey)
    expect(storedKey(d.db, 'commitments', commitment.id)).not.toBe(oldKey)
  })
})

describe('tombstones written by a device still on the old key formula', () => {
  it('keeps a deleted goal deleted', async () => {
    const a = device()
    const b = device()
    const goal = createGoal(INSTALL_CONTENT_SCOPE, { wish: 'Run a half marathon', createdAt: SAME_MS }, { db: a.db })

    // What a pre-upgrade device wrote for this goal: `title::created:<created_at>`, because the
    // goals table has no `title` column.
    recordDeletionTombstone('goals', `title::created:${SAME_MS}`, b.raw)

    await sync(a, b)

    expect(count(b.db, 'goals')).toBe(0)
    expect(goal.id).toBeGreaterThan(0)
  })

  it('does not apply the old commitments key, which identified every commitment at once', async () => {
    const a = device()
    const b = device()
    createCommitment({ title: 'Weekly review', metric: 'reviews', threshold: 3 }, { db: a.db })

    // Every commitment used to share this literal key, so it cannot name the row that was
    // deleted. Applying it would delete all of them, which is worse than a resurrected row.
    recordDeletionTombstone('commitments', 'pledge::created:', b.raw)

    await sync(a, b)

    expect(count(b.db, 'commitments')).toBe(1)
  })
})
