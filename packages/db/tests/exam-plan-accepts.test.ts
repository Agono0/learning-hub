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
