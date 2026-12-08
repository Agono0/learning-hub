/**
 * A block a person moved survives the rebuild of its range (#5598).
 *
 * The rebuild replaces a week from the weekly template: it deletes the range and inserts what the
 * template places. A moved row is the exception, and it has to be an exception twice over - the row
 * stays where it was moved to, and the template does not put a second copy back on the slot it came
 * from. Before this, the move was undone by the next rebuild, which the move dialog had to warn about.
 */
import Database from 'better-sqlite3'
import { drizzle } from 'drizzle-orm/better-sqlite3'
import { beforeEach, describe, expect, it } from 'vitest'
import * as schema from '../src/schema'
import { ensureSchemaIndexes, ensureSchemaTables } from '../src/schema-ddl'
import { setDb, type LearningHubDB, type RawSqliteHandle } from '../src/index'
import {
  listPlannedBlocks,
  movePlannedBlock,
  replacePlannedBlocks,
} from '../src/repos/planned-blocks'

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

describe('a moved block survives the rebuild of its range', () => {
  let db: LearningHubDB
  beforeEach(() => {
    db = open()
  })

  it('stays where it was moved to, and the template does not place it back', () => {
    replacePlannedBlocks([block(540)], RANGE)
    const [placed] = listPlannedBlocks(RANGE)
    expect(placed).toBeDefined()
    movePlannedBlock(placed!.id, { date: '2026-03-12', startMinute: 720, endMinute: 780 })

    // The rebuild that used to delete the moved row and re-place the block on 2026-03-10.
    replacePlannedBlocks([block(540)], RANGE)

    const rows = listPlannedBlocks(RANGE)
    expect(rows.map((row) => `${row.date}@${row.startMinute}`)).toEqual(['2026-03-12@720'])
    expect(rows[0]).toMatchObject({
      movedFromDate: '2026-03-10',
      movedFromStartMinute: 540,
    })
  })

  it('keeps the day the template put it on across a second move', () => {
    replacePlannedBlocks([block(540)], RANGE)
    const [placed] = listPlannedBlocks(RANGE)
    movePlannedBlock(placed!.id, { date: '2026-03-12', startMinute: 720, endMinute: 780 })
    const [once] = listPlannedBlocks(RANGE)
    movePlannedBlock(once!.id, { date: '2026-03-13', startMinute: 780, endMinute: 840 })

    const [twice] = listPlannedBlocks(RANGE)
    expect(twice).toMatchObject({
      date: '2026-03-13',
      startMinute: 780,
      movedFromDate: '2026-03-10',
      movedFromStartMinute: 540,
    })
  })

  it('leaves a block nobody moved alone, exactly as before', () => {
    replacePlannedBlocks([block(540), block(660)], RANGE)
    replacePlannedBlocks([block(540), block(660)], RANGE)
    const rows = listPlannedBlocks(RANGE)
    expect(rows.map((row) => row.startMinute).sort((a, b) => a - b)).toEqual([540, 660])
    expect(rows.every((row) => row.movedFromDate === null)).toBe(true)
  })
})
