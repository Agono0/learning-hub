/**
 * A planned block belongs to a seat (#8209).
 *
 * Two members of one workspace could not both plan 09:00 - the global unique index refused the second
 * - and every read returned both weeks. These cases are the two seats side by side, and the install's
 * own week still behaving as it always did.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import {
  getPlannedBlock,
  listPlannedBlocks,
  movePlannedBlock,
  replacePlannedBlocks,
} from '../src/repos/planned-blocks'
import { removePlannedBlock } from '../src/repos/planned-block-removal'

const dbPath = join(mkdtempSync(join(tmpdir(), 'lh-block-seat-')), 's.db')

beforeAll(async () => {
  process.env.LEARNING_HUB_DB = dbPath
  const dbm: typeof import('../src/index') = await import('../src/index')
  await dbm.initDb({ path: dbPath })
})

const member = (learnerId: string) => ({ learnerId, workspaceId: 'ws-a' })
const block = (date: string) => ({
  date,
  startMinute: 540,
  endMinute: 570,
  minutes: 30,
  courseId: null,
  label: 'Biology',
  source: 'study-plan',
})

describe('a planned block and the seat that owns it', () => {
  it('lets two members plan the same slot on the same day', () => {
    const a = replacePlannedBlocks(
      [block('2026-12-07')],
      { from: '2026-12-07', to: '2026-12-13' },
      { seat: member('actor-a') },
    )
    const b = replacePlannedBlocks(
      [block('2026-12-07')],
      { from: '2026-12-07', to: '2026-12-13' },
      { seat: member('actor-b') },
    )
    expect(a.created).toBe(1)
    expect(b.created).toBe(1)
    expect(
      listPlannedBlocks({ from: '2026-12-07', to: '2026-12-13' }, { seat: member('actor-a') }),
    ).toHaveLength(1)
    expect(
      listPlannedBlocks({ from: '2026-12-07', to: '2026-12-13' }, { seat: member('actor-b') }),
    ).toHaveLength(1)
  })

  it("rebuilds one seat's week without touching another's", () => {
    replacePlannedBlocks(
      [block('2026-12-14')],
      { from: '2026-12-14', to: '2026-12-20' },
      { seat: member('actor-a') },
    )
    replacePlannedBlocks(
      [block('2026-12-14')],
      { from: '2026-12-14', to: '2026-12-20' },
      { seat: member('actor-b') },
    )
    const rebuilt = replacePlannedBlocks(
      [],
      { from: '2026-12-14', to: '2026-12-20' },
      { seat: member('actor-a') },
    )
    expect(rebuilt.deleted).toBe(1)
    expect(
      listPlannedBlocks({ from: '2026-12-14', to: '2026-12-20' }, { seat: member('actor-b') }),
    ).toHaveLength(1)
  })

  it("gives a member who has never planned anything an empty week, not the install's", () => {
    replacePlannedBlocks([block('2026-12-21')], { from: '2026-12-21', to: '2026-12-27' })
    expect(listPlannedBlocks({ from: '2026-12-21', to: '2026-12-27' })).toHaveLength(1)
    expect(
      listPlannedBlocks({ from: '2026-12-21', to: '2026-12-27' }, { seat: member('actor-c') }),
    ).toHaveLength(0)
  })

  it("will not read, move or remove another seat's block by id", () => {
    replacePlannedBlocks(
      [block('2026-12-28')],
      { from: '2026-12-28', to: '2027-01-03' },
      { seat: member('actor-a') },
    )
    const row = listPlannedBlocks(
      { from: '2026-12-28', to: '2027-01-03' },
      { seat: member('actor-a') },
    )[0]!
    expect(getPlannedBlock(row.id, { seat: member('actor-b') })).toBeNull()
    expect(
      movePlannedBlock(
        row.id,
        { date: '2026-12-29', startMinute: 600, endMinute: 630 },
        { seat: member('actor-b') },
      ),
    ).toBeNull()
    expect(removePlannedBlock(row.id, { seat: member('actor-b') })).toBeNull()
    expect(getPlannedBlock(row.id, { seat: member('actor-a') })).not.toBeNull()
  })
})
