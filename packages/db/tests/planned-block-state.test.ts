/**
 * F13: a planned block's state (status, partial and actual seconds) survives a replace when the
 * block keeps its day and start minute, and is cleared when the block moves. Migration 628 adds
 * the columns to an existing database.
 */
import Database from 'better-sqlite3'
import { drizzle } from 'drizzle-orm/better-sqlite3'
import { beforeEach, describe, expect, it } from 'vitest'
import * as schema from '../src/schema'
import { plannedBlocks } from '../src/schema'
import { ensureSchemaIndexes, ensureSchemaTables } from '../src/schema-ddl'
import { setDb, type LearningHubDB, type RawSqliteHandle } from '../src/index'
import { listPlannedBlocks, replacePlannedBlocks } from '../src/repos/planned-blocks'
import { focusBlockLinkMigration } from '../src/migrations/628-focus-block-link'
import { storedToRows, rowsToStored } from '../../core/src/planner/block-rows'

const RANGE = { from: '2026-03-08', to: '2026-03-14' }
const block = (startMinute: number, date = '2026-03-10') => ({
  date,
  startMinute,
  endMinute: startMinute + 60,
  minutes: 60,
  courseId: null,
  label: 'Physics',
})

function open(): LearningHubDB {
  const sqlite = new Database(':memory:')
  const raw = sqlite as unknown as RawSqliteHandle
  ensureSchemaTables(raw)
  ensureSchemaIndexes(raw)
  const db = drizzle(sqlite, { schema }) as unknown as LearningHubDB
  setDb(db)
  return db
}

describe('planned block state across a replace', () => {
  let db: LearningHubDB
  beforeEach(() => {
    db = open()
    replacePlannedBlocks([block(540)], RANGE)
    db.update(plannedBlocks).set({ status: 'done', partialSeconds: 900, actualSeconds: 1500 }).run()
  })

  it('keeps state when the block keeps its day and start minute', () => {
    replacePlannedBlocks([block(540)], RANGE)
    const [row] = listPlannedBlocks(RANGE)
    expect(row).toMatchObject({
      startMinute: 540,
      endMinute: 600,
      status: 'done',
      partialSeconds: 900,
      actualSeconds: 1500,
    })
  })

  it('clears state when the block moves to another start minute', () => {
    replacePlannedBlocks([block(600)], RANGE)
    const [row] = listPlannedBlocks(RANGE)
    expect(row).toMatchObject({
      startMinute: 600,
      status: null,
      partialSeconds: null,
      actualSeconds: null,
    })
  })

  it('never carries state across dates', () => {
    replacePlannedBlocks([block(540, '2026-03-11')], RANGE)
    const [row] = listPlannedBlocks(RANGE)
    expect(row).toMatchObject({ date: '2026-03-11', status: null, actualSeconds: null })
  })

  it('drops state with a block that is gone and leaves other days alone', () => {
    replacePlannedBlocks([], RANGE)
    expect(listPlannedBlocks(RANGE)).toHaveLength(0)
    replacePlannedBlocks([block(540)], RANGE)
    expect(listPlannedBlocks(RANGE)[0]?.status).toBeNull()
  })
})

describe('the reschedule model carries state the same way', () => {
  const stored = {
    ...block(540),
    status: 'done',
    partialSeconds: 900,
    actualSeconds: 1500,
  }
  it('keeps state on an unmoved block', () => {
    const { rows, meta } = storedToRows([stored])
    const { blocks } = rowsToStored(rows, meta)
    expect(blocks[0]).toMatchObject({ status: 'done', partialSeconds: 900, actualSeconds: 1500 })
  })
  it('clears state on a moved block', () => {
    const { rows, meta } = storedToRows([stored])
    const moved = rows.map((r) => ({ ...r, startMinute: 600, endMinute: 660 }))
    const { blocks } = rowsToStored(moved, meta)
    expect(blocks[0]).toMatchObject({
      startMinute: 600,
      status: null,
      partialSeconds: null,
      actualSeconds: null,
    })
  })
})

describe('migration 628', () => {
  it('adds the four columns to an existing database, twice without harm', () => {
    const sqlite = new Database(':memory:')
    sqlite.exec(
      'CREATE TABLE planned_blocks (id INTEGER PRIMARY KEY); CREATE TABLE focus_session_records (id TEXT PRIMARY KEY)',
    )
    const ctx = {
      addColumn(table: string, column: string, type: string) {
        const cols = sqlite.prepare(`PRAGMA table_info(${table})`).all() as { name: string }[]
        if (!cols.some((c) => c.name === column)) {
          sqlite.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${type}`)
        }
      },
    }
    focusBlockLinkMigration.up(ctx as never)
    focusBlockLinkMigration.up(ctx as never)
    const names = (t: string) =>
      (sqlite.prepare(`PRAGMA table_info(${t})`).all() as { name: string }[]).map((c) => c.name)
    expect(names('planned_blocks')).toEqual(
      expect.arrayContaining(['status', 'partial_seconds', 'actual_seconds']),
    )
    expect(names('focus_session_records')).toContain('block_id')
    expect(focusBlockLinkMigration.id).toBe(628)
  })
})
