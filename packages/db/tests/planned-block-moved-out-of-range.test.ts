/**
 * #5598: a rebuild must not place the template's copy back into the slot a block was moved out of,
 * even when the block has left the week being rebuilt. `replacePlannedBlocks` walks the rows inside
 * the range it is replacing, so a block moved to another week is not among them; its origin slot has
 * to be found on its own or the learner ends up with the same block twice, one in each week.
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
/** What `POST /api/planner/blocks` does: place the saved plan over the week again. */
const rebuild = (blocks: readonly PlannedBlockInput[]) => replacePlannedBlocks(blocks, RANGE)
const slots = () => listPlannedBlocks(RANGE).map((r) => `${r.date}:${r.startMinute}`)
const at = (startMinute: number) =>
  listPlannedBlocks(RANGE).find((r) => r.startMinute === startMinute)!

function open(): LearningHubDB {
  const sqlite = new Database(':memory:')
  const raw = sqlite as unknown as RawSqliteHandle
  ensureSchemaTables(raw)
  ensureSchemaIndexes(raw)
  const db = drizzle(sqlite, { schema }) as unknown as LearningHubDB
  setDb(db)
  return db
}

describe('a block moved out of the week being rebuilt', () => {
  beforeEach(() => {
    open()
    replacePlannedBlocks([block(540), block(600)], RANGE)
  })

  it('does not come back in the week it left', () => {
    movePlannedBlock(at(540).id, { date: '2026-03-20', startMinute: 900, endMinute: 960 })
    rebuild([block(540), block(600)])
    expect(slots()).not.toContain('2026-03-10:540')
    expect(slots()).toContain('2026-03-10:600')
  })

  it('keeps a block moved inside the week where it was put, with one copy of it', () => {
    movePlannedBlock(at(540).id, { date: '2026-03-11', startMinute: 900, endMinute: 960 })
    rebuild([block(540), block(600)])
    expect(slots()).toEqual(['2026-03-10:600', '2026-03-11:900'])
  })
})
