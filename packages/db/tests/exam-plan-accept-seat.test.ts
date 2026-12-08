/**
 * An acceptance belongs to a seat (#8212).
 *
 * On a workspace-shared exam date the acceptance used to be one row per exam, so the first member to
 * accept used up it: every other member was refused with that member's date and got none of the
 * blocks. These cases are two members side by side, and a discard that must not take the other
 * member's acceptance with it.
 *
 * The two members are given different block days on purpose: `planned_blocks` still has a global
 * unique index on `(date, start_minute)` until #8209, so the same 09:00 slot cannot be planned twice
 * in one install yet - which is that issue, not this one.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'

const dbPath = join(mkdtempSync(join(tmpdir(), 'lh-accept-seat-')), 's.db')

let dbm: typeof import('../src/index')

beforeAll(async () => {
  process.env.LEARNING_HUB_DB = dbPath
  dbm = await import('../src/index')
  await dbm.initDb({ path: dbPath })
})

const member = (learnerId: string) => ({ seat: { learnerId, workspaceId: 'ws-a' } })

const blockOn = (date: string) => [
  { date, startMinute: 540, endMinute: 570, minutes: 30, label: 'Biology final' },
]

describe('an acceptance and the seat that made it', () => {
  it('lets two members accept the same shared exam, each with their own row', () => {
    const first = dbm.acceptExamPlan(
      {
        examId: 31,
        examTitle: 'Biology final',
        acceptedAt: '2026-12-01T09:00:00.000Z',
        plannedReviews: 40,
        blocks: blockOn('2026-12-05'),
      },
      member('actor-a'),
    )
    const second = dbm.acceptExamPlan(
      {
        examId: 31,
        examTitle: 'Biology final',
        acceptedAt: '2026-12-02T09:00:00.000Z',
        plannedReviews: 40,
        blocks: blockOn('2026-12-06'),
      },
      member('actor-b'),
    )
    expect(first).toEqual({ created: true, blockCount: 1, totalMinutes: 30 })
    expect(second).toEqual({ created: true, blockCount: 1, totalMinutes: 30 })
    expect(dbm.getPlanAcceptance(31, member('actor-a'))?.acceptedAt).toBe(
      '2026-12-01T09:00:00.000Z',
    )
    expect(dbm.getPlanAcceptance(31, member('actor-b'))?.acceptedAt).toBe(
      '2026-12-02T09:00:00.000Z',
    )
  })

  it('refuses only the same seat accepting twice', () => {
    dbm.acceptExamPlan(
      {
        examId: 32,
        examTitle: 'Chemistry final',
        acceptedAt: '2026-12-01T09:00:00.000Z',
        plannedReviews: 20,
        blocks: blockOn('2026-12-07'),
      },
      member('actor-a'),
    )
    const repeat = dbm.acceptExamPlan(
      {
        examId: 32,
        examTitle: 'Chemistry final',
        acceptedAt: '2026-12-04T09:00:00.000Z',
        plannedReviews: 20,
        blocks: blockOn('2026-12-08'),
      },
      member('actor-a'),
    )
    expect(repeat).toEqual({ created: false, acceptedAt: '2026-12-01T09:00:00.000Z' })
  })

  it("keeps another member's acceptance when one member discards their plan", () => {
    dbm.acceptExamPlan(
      {
        examId: 33,
        examTitle: 'Physics final',
        acceptedAt: '2026-12-01T09:00:00.000Z',
        plannedReviews: 20,
        blocks: blockOn('2026-12-09'),
      },
      member('actor-a'),
    )
    dbm.acceptExamPlan(
      {
        examId: 33,
        examTitle: 'Physics final',
        acceptedAt: '2026-12-02T09:00:00.000Z',
        plannedReviews: 20,
        blocks: blockOn('2026-12-10'),
      },
      member('actor-b'),
    )
    dbm.discardSavedPlan(33, member('actor-a'))
    expect(dbm.getPlanAcceptance(33, member('actor-a'))).toBeNull()
    expect(dbm.getPlanAcceptance(33, member('actor-b'))?.acceptedAt).toBe(
      '2026-12-02T09:00:00.000Z',
    )
  })
})
