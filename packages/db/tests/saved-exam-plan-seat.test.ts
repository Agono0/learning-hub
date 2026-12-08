/**
 * The saved plan belongs to a seat (#8213).
 *
 * On a workspace-shared exam date the row used to be one per exam, so a second member's regenerate
 * replaced the first member's plan - acceptance included - and the first member read the second's
 * assumptions back as their own. These cases are the two seats side by side, and the install's own
 * row still behaving as it always did.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'

const dbPath = join(mkdtempSync(join(tmpdir(), 'lh-saved-plan-seat-')), 's.db')

let dbm: typeof import('../src/index')

beforeAll(async () => {
  process.env.LEARNING_HUB_DB = dbPath
  dbm = await import('../src/index')
  await dbm.initDb({ path: dbPath })
})

const member = (learnerId: string) => ({ seat: { learnerId, workspaceId: 'ws-a' } })

describe('a saved plan and the seat that owns it', () => {
  it('keeps each member\'s plan, so a second regenerate does not replace the first', () => {
    const first = dbm.saveExamPlan(
      { examId: 21, computedAt: '2026-12-01T09:00:00.000Z', assumptions: { plannedReviews: 40 } },
      member('actor-a'),
    )
    const second = dbm.saveExamPlan(
      { examId: 21, computedAt: '2026-12-02T09:00:00.000Z', assumptions: { plannedReviews: 90 } },
      member('actor-b'),
    )
    expect(second.id).not.toBe(first.id)
    expect(dbm.getSavedExamPlan(21, member('actor-a'))?.assumptionsJson).toContain('40')
    expect(dbm.getSavedExamPlan(21, member('actor-b'))?.assumptionsJson).toContain('90')
  })

  it('replaces only the calling seat\'s own plan on recompute', () => {
    dbm.saveExamPlan(
      { examId: 22, computedAt: '2026-12-01T09:00:00.000Z', assumptions: { plannedReviews: 10 } },
      member('actor-a'),
    )
    const again = dbm.saveExamPlan(
      { examId: 22, computedAt: '2026-12-03T09:00:00.000Z', assumptions: { plannedReviews: 20 } },
      member('actor-a'),
    )
    expect(dbm.getSavedExamPlan(22, member('actor-a'))?.id).toBe(again.id)
    expect(dbm.getSavedExamPlan(22, member('actor-a'))?.computedAt).toBe('2026-12-03T09:00:00.000Z')
  })

  it('gives a member who has never saved one nothing, rather than the install\'s plan', () => {
    dbm.saveExamPlan({
      examId: 23,
      computedAt: '2026-12-01T09:00:00.000Z',
      assumptions: { plannedReviews: 70 },
    })
    expect(dbm.getSavedExamPlan(23)?.assumptionsJson).toContain('70')
    expect(dbm.getSavedExamPlan(23, member('actor-a'))).toBeNull()
  })

  it('discards the calling seat\'s plan and leaves another member\'s alone', () => {
    dbm.saveExamPlan(
      { examId: 24, computedAt: '2026-12-01T09:00:00.000Z', assumptions: { plannedReviews: 30 } },
      member('actor-a'),
    )
    dbm.saveExamPlan(
      { examId: 24, computedAt: '2026-12-01T09:00:00.000Z', assumptions: { plannedReviews: 30 } },
      member('actor-b'),
    )
    const result = dbm.discardSavedPlan(24, member('actor-a'))
    expect(result.discarded).toBe(true)
    expect(dbm.getSavedExamPlan(24, member('actor-a'))).toBeNull()
    expect(dbm.getSavedExamPlan(24, member('actor-b'))).not.toBeNull()
  })
})
