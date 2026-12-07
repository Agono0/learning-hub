/**
 * #5598: a block the learner moved to another day survives a rebuild of the week where they put it,
 * and the template does not place a second copy back in the slot it was moved out of. Migration 762
 * adds the column to an existing database.
 *
 * A rebuild is what the planner does whenever the week is placed from the saved plan
 * (`POST /api/planner/blocks`): the range is deleted and the plan placed again. `placeWeeklyPlan` is
 * pure and knows only the plan and the free time, so without `moved_from` a moved block cannot be
 * told apart from a placed one and the origin slot comes back as a second copy.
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
  type PlannedBlockInput,
} from '../src/repos/planned-blocks'
import { plannedBlockMovedFromMigration } from '../src/migrations/762-planned-block-moved-from'

const RANGE = { from: '2026-03-08', to: '2026-03-14' }
const block = (startMinute: number, date = '2026-03-10', source?: string): PlannedBlockInput => ({
  date,
  startMinute,
  endMinute: startMinute + 60,
  minutes: 60,
  courseId: null,
  label: 'Physics',
  ...(source ? { source } : {}),
})
/** What `POST /api/planner/blocks` does: place the plan over the range, keeping the learner's moves. */
const rebuild = (blocks: readonly PlannedBlockInput[]) =>
  replacePlannedBlocks(blocks, RANGE, { preserveMoved: true })
const slots = () => listPlannedBlocks(RANGE).map((r) => `${r.date}:${r.startMinute}`)
const at = (startMinute: number) => listPlannedBlocks(RANGE).find((r) => r.startMinute === startMinute)!

function open(): LearningHubDB {
  const sqlite = new Database(':memory:')
  const raw = sqlite as unknown as RawSqliteHandle
  ensureSchemaTables(raw)
  ensureSchemaIndexes(raw)
  const db = drizzle(sqlite, { schema }) as unknown as LearningHubDB
  setDb(db)
  return db
}

describe('a moved block across a rebuild of the week', () => {
  beforeEach(() => {
    open()
    replacePlannedBlocks([block(540), block(600)], RANGE)
  })

  it('stays where it was put, and nothing is placed back at its origin', () => {
    const moved = movePlannedBlock(at(540).id, {
      date: '2026-03-11',
      startMinute: 900,
      endMinute: 960,
    })
    expect(moved).toMatchObject({ date: '2026-03-11', movedFrom: '2026-03-10:540' })

    rebuild([block(540), block(600)])

    expect(slots()).toEqual(['2026-03-10:600', '2026-03-11:900'])
  })

  it('keeps one copy at the final position after a second move', () => {
    movePlannedBlock(at(540).id, { date: '2026-03-11', startMinute: 900, endMinute: 960 })
    const moved = movePlannedBlock(at(900).id, {
      date: '2026-03-12',
      startMinute: 780,
      endMinute: 840,
    })
    // The first origin is kept, not the intermediate slot: that is the slot the plan owns.
    expect(moved).toMatchObject({ date: '2026-03-12', movedFrom: '2026-03-10:540' })

    rebuild([block(540), block(600)])

    expect(slots()).toEqual(['2026-03-10:600', '2026-03-12:780'])
  })

  it('follows a block the learner moved back to the slot it came from', () => {
    movePlannedBlock(at(540).id, { date: '2026-03-11', startMinute: 900, endMinute: 960 })
    rebuild([block(540), block(600)])
    movePlannedBlock(at(900).id, { date: '2026-03-10', startMinute: 540, endMinute: 600 })

    rebuild([block(540), block(600)])

    expect(slots()).toEqual(['2026-03-10:540', '2026-03-10:600'])
  })

  it('does not place a plan block onto the slot a moved block now occupies', () => {
    movePlannedBlock(at(540).id, { date: '2026-03-11', startMinute: 900, endMinute: 960 })

    // The plan changed between the move and the rebuild and now wants that slot too. Placing it would
    // hit the `(date, start_minute)` index; the block the learner moved is the one that stays.
    rebuild([block(540), block(600), block(900, '2026-03-11')])

    expect(slots()).toEqual(['2026-03-10:600', '2026-03-11:900'])
  })

  it('leaves the origin unplaced when the block was moved out of the range', () => {
    movePlannedBlock(at(540).id, { date: '2026-03-20', startMinute: 900, endMinute: 960 })

    rebuild([block(540), block(600)])

    expect(slots()).toEqual(['2026-03-10:600'])
    expect(
      listPlannedBlocks({ from: '2026-03-20', to: '2026-03-20' }).map((r) => r.startMinute),
    ).toEqual([900])
  })

  it('leaves the moved row alone but still replaces the rest of its week', () => {
    movePlannedBlock(at(540).id, { date: '2026-03-11', startMinute: 900, endMinute: 960 })

    rebuild([block(600)])

    expect(slots()).toEqual(['2026-03-10:600', '2026-03-11:900'])
  })
})

describe('blocks the learner did not move keep today’s behaviour', () => {
  beforeEach(() => {
    open()
  })

  it('replaces a placed row whose day the plan changed', () => {
    replacePlannedBlocks([block(540)], RANGE)
    replacePlannedBlocks([block(540, '2026-03-11')], RANGE)

    expect(slots()).toEqual(['2026-03-11:540'])
  })

  it('replaces an imported row from the plan, as it does today', () => {
    replacePlannedBlocks([block(540, '2026-03-10', 'import')], RANGE)
    replacePlannedBlocks([block(540)], RANGE)

    expect(listPlannedBlocks(RANGE)[0]).toMatchObject({
      startMinute: 540,
      source: 'study-plan',
      movedFrom: null,
    })
  })

  it('replaces a moved row too unless the caller asks for it to be kept', () => {
    replacePlannedBlocks([block(540), block(600)], RANGE)
    movePlannedBlock(at(540).id, { date: '2026-03-11', startMinute: 900, endMinute: 960 })

    replacePlannedBlocks([block(540), block(600)], RANGE)

    expect(slots()).toEqual(['2026-03-10:540', '2026-03-10:600'])
  })

  it('keeps the marker when a re-place hands the stored row back', () => {
    // What rebalance and reschedule do: they read the rows, move some, and write the day back.
    replacePlannedBlocks([block(540), { ...block(900, '2026-03-11'), movedFrom: '2026-03-10:540' }], RANGE)

    rebuild([block(540), block(600)])

    expect(slots()).toEqual(['2026-03-10:600', '2026-03-11:900'])
  })
})

describe('migration 762', () => {
  it('adds the column to an existing database, twice without harm', () => {
    const sqlite = new Database(':memory:')
    sqlite.exec('CREATE TABLE planned_blocks (id INTEGER PRIMARY KEY)')
    const ctx = {
      addColumn(table: string, column: string, type: string) {
        const cols = sqlite.prepare(`PRAGMA table_info(${table})`).all() as { name: string }[]
        if (!cols.some((c) => c.name === column)) {
          sqlite.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${type}`)
        }
      },
    }
    plannedBlockMovedFromMigration.up(ctx as never)
    plannedBlockMovedFromMigration.up(ctx as never)
    const names = (sqlite.prepare('PRAGMA table_info(planned_blocks)').all() as { name: string }[]).map(
      (c) => c.name,
    )
    expect(names).toContain('moved_from')
    expect(plannedBlockMovedFromMigration.id).toBe(762)
  })
})
