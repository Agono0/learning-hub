import { beforeEach, describe, expect, it } from 'vitest'
import Database from 'better-sqlite3'
import { drizzle } from 'drizzle-orm/better-sqlite3'
import * as schema from '../src/schema'
import { plannedBlocks } from '../src/schema'
import { ensureSchemaIndexes, ensureSchemaTables } from '../src/schema-ddl'
import { MIGRATIONS, runMigrations } from '../src/migrations'
import { setDb, type LearningHubDB, type RawSqliteHandle } from '../src/index'
import { listPlannedBlocks, replacePlannedBlocks } from '../src/repos/planned-blocks'

function createInMemoryDb(): { raw: RawSqliteHandle; db: LearningHubDB } {
  const sqlite = new Database(':memory:')
  sqlite.pragma('foreign_keys = ON')
  const raw = sqlite as unknown as RawSqliteHandle
  ensureSchemaTables(raw)
  runMigrations(raw, MIGRATIONS)
  ensureSchemaIndexes(raw)
  const db = drizzle(sqlite, { schema }) as unknown as LearningHubDB
  setDb(db)
  return { raw, db }
}

describe('PLN-275 a planned block records the zone that made its day', () => {
  let db: LearningHubDB

  beforeEach(() => {
    ;({ db } = createInMemoryDb())
  })

  it('has migration 516 registered in numeric position', () => {
    const ids = MIGRATIONS.map((m) => m.id)
    expect(ids).toContain(516)
    expect(ids).toEqual([...ids].sort((a, b) => a - b))
  })

  it('stores the planning zone and the device offset beside the day key', () => {
    const result = replacePlannedBlocks(
      [
        {
          date: '2026-03-10',
          startMinute: 540,
          endMinute: 600,
          minutes: 60,
          courseId: null,
          label: 'Physics',
          planningZone: 'Africa/Cairo',
          deviceOffsetMinutes: 540,
        },
      ],
      { from: '2026-03-08', to: '2026-03-14' },
      { db },
    )
    expect(result.created).toBe(1)
    const [row] = db.select().from(plannedBlocks).all()
    // The day comes from the planning zone; the device offset is stored and never used for it.
    expect(row?.date).toBe('2026-03-10')
    expect(row?.planningZone).toBe('Africa/Cairo')
    expect(row?.deviceOffsetMinutes).toBe(540)
    expect(listPlannedBlocks({ from: '2026-03-08', to: '2026-03-14' }, { db })).toHaveLength(1)
  })

  it('still stores a block from a caller that says nothing about zones', () => {
    // The column is additive: a caller that predates PLN-275 keeps working, with nulls.
    replacePlannedBlocks(
      [
        {
          date: '2026-03-10',
          startMinute: 600,
          endMinute: 660,
          minutes: 60,
          courseId: null,
          label: 'Chemistry',
        },
      ],
      { from: '2026-03-08', to: '2026-03-14' },
      { db },
    )
    const [row] = db.select().from(plannedBlocks).all()
    expect(row?.planningZone).toBeNull()
    expect(row?.deviceOffsetMinutes).toBeNull()
  })
})
