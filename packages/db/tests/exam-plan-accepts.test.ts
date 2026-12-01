/**
 * PLN-321 storage: one acceptance per exam, a repeat call returns the first row instead of a second.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'

const dbPath = join(mkdtempSync(join(tmpdir(), 'lh-accepts-')), 'a.db')

let dbm: typeof import('../src/index')

beforeAll(async () => {
  process.env.LEARNING_HUB_DB = dbPath
  dbm = await import('../src/index')
  await dbm.initDb({ path: dbPath })
})

const input = {
  examId: 42,
  examTitle: 'Statistics final',
  acceptedAt: '2026-12-01T09:00:00.000Z',
  blockCount: 3,
  totalMinutes: 45,
  plannedReviews: 120,
}

describe('exam plan acceptances', () => {
  it('records an acceptance and reads it back', () => {
    expect(dbm.getPlanAcceptance(42)).toBeNull()
    const { row, created } = dbm.recordPlanAcceptance(input)
    expect(created).toBe(true)
    expect(row.examId).toBe(42)
    expect(dbm.getPlanAcceptance(42)?.totalMinutes).toBe(45)
  })

  it('returns the first acceptance on a repeat instead of writing a second', () => {
    const again = dbm.recordPlanAcceptance({ ...input, acceptedAt: '2026-12-02T09:00:00.000Z' })
    expect(again.created).toBe(false)
    expect(again.row.acceptedAt).toBe('2026-12-01T09:00:00.000Z')
    const all = dbm.getDb().select().from(dbm.examPlanAccepts).all()
    expect(all).toHaveLength(1)
  })
})

describe('acceptExamPlan', () => {
  const blocks = [
    {
      date: '2026-12-02',
      startMinute: 540,
      endMinute: 570,
      minutes: 30,
      label: 'Statistics final — reviews',
    },
    {
      date: '2026-12-03',
      startMinute: 540,
      endMinute: 555,
      minutes: 15,
      label: 'Statistics final — reviews',
    },
  ]

  it('creates the blocks and the acceptance together', () => {
    const result = dbm.acceptExamPlan({
      examId: 7,
      examTitle: 'Statistics final',
      acceptedAt: '2026-12-01T10:00:00.000Z',
      plannedReviews: 90,
      blocks,
    })
    expect(result).toEqual({ created: true, blockCount: 2, totalMinutes: 45 })
    const stored = dbm.listPlannedBlocks({ from: '2026-12-02', to: '2026-12-03' })
    expect(stored).toHaveLength(2)
    expect(stored.map((b) => b.source)).toEqual(['exam-prep', 'exam-prep'])
    expect(stored.map((b) => b.examId)).toEqual([7, 7])
    expect(dbm.getPlanAcceptance(7)?.blockCount).toBe(2)
  })

  it('returns the first acceptance on a repeat and creates no second set of blocks', () => {
    const again = dbm.acceptExamPlan({
      examId: 7,
      examTitle: 'Statistics final',
      acceptedAt: '2026-12-02T10:00:00.000Z',
      plannedReviews: 90,
      blocks,
    })
    expect(again).toEqual({ created: false, acceptedAt: '2026-12-01T10:00:00.000Z' })
    expect(dbm.listPlannedBlocks({ from: '2026-12-02', to: '2026-12-03' })).toHaveLength(2)
  })
})
