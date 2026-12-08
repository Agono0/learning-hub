import { describe, expect, it } from 'vitest'
import {
  PRACTICE_CHROME,
  PRACTICE_COUNTS_TOWARD_STATS,
  PRACTICE_UNTOUCHED_FIELDS,
  applyPracticeGrade,
  canPractise,
  practiceRun,
  practiceStatus,
  pretendIntervals,
} from '../src/cards/practice'

/** A card with every scheduling field populated, so a change to any of them would be visible. */
const card = {
  id: 7,
  suspended: false,
  buryUntil: null,
  retired: false,
  due: '2026-01-01T00:00:00.000Z',
  stability: 3.5,
  difficulty: 5.1,
  scheduledDays: 12,
  state: 2,
  reps: 9,
  lapses: 2,
  lastReview: '2026-01-05T09:00:00.000Z',
  learningStep: 0,
}

const preview = [
  {
    grade: 1 as const,
    dueAt: '2026-02-01T00:00:00.000Z',
    scheduledDays: 1,
    interval: { count: 1, unit: 'day' as const, lessThanOne: false },
  },
  {
    grade: 2 as const,
    dueAt: '2026-02-04T00:00:00.000Z',
    scheduledDays: 3,
    interval: { count: 3, unit: 'day' as const, lessThanOne: false },
  },
  {
    grade: 3 as const,
    dueAt: '2026-02-12T00:00:00.000Z',
    scheduledDays: 11,
    interval: { count: 11, unit: 'day' as const, lessThanOne: false },
  },
  {
    grade: 4 as const,
    dueAt: '2026-03-01T00:00:00.000Z',
    scheduledDays: 28,
    interval: { count: 1, unit: 'month' as const, lessThanOne: false },
  },
]

describe('PRC-001 practising leaves no trace', () => {
  it('returns the card unchanged and writes no review-log row', () => {
    const before = { ...card }
    const outcome = applyPracticeGrade(card, 3)
    expect(outcome.revlog).toBeNull()
    expect(outcome.recorded).toBe(false)
    // Same object: the no-write contract holds by reference, not just by value.
    expect(outcome.card).toBe(card)
    for (const field of PRACTICE_UNTOUCHED_FIELDS) {
      expect(outcome.card[field as keyof typeof card]).toEqual(before[field as keyof typeof card])
    }
  })

  it('keeps the chrome marker distinct from a review', () => {
    expect(PRACTICE_CHROME.marker).toBe('practice')
    expect(PRACTICE_CHROME.records).toBe(false)
    const run = practiceRun({ card, preview })
    expect(run.chrome).toBe(PRACTICE_CHROME.marker)
  })

  it('practises a suspended, buried and retired card and never changes the status', () => {
    const asOf = new Date('2026-02-01T00:00:00.000Z')
    const statuses = [
      practiceStatus({ id: 1, suspended: true }, asOf),
      practiceStatus({ id: 2, buryUntil: '2026-02-02T00:00:00.000Z' }, asOf),
      practiceStatus({ id: 3, retired: true }, asOf),
      practiceStatus({ id: 4 }, asOf),
    ]
    expect(statuses).toEqual(['suspended', 'buried', 'retired', 'active'])
    for (const row of [
      { id: 1, suspended: true },
      { id: 2, buryUntil: '2026-02-02T00:00:00.000Z' },
      { id: 3, retired: true },
    ]) {
      expect(canPractise(row)).toBe(true)
      const run = practiceRun({ card: row, preview, asOf })
      // The status line names it once; the row itself is returned untouched.
      expect(run.statusLine).not.toBeNull()
      expect(run.card).toBe(row)
    }
  })
})

describe('PRC-002 the practice shows pretend intervals', () => {
  it('marks every interval from previewGrades as pretend and keeps the real intervals', () => {
    const intervals = pretendIntervals(preview)
    expect(intervals).toHaveLength(preview.length)
    for (const [i, interval] of intervals.entries()) {
      expect(interval.pretend).toBe(true)
      expect(interval.interval).toEqual(preview[i]!.interval)
      expect(interval.dueAt).toBe(preview[i]!.dueAt)
    }
  })

  it('keeps the marker for the whole run and excludes practice from stats', () => {
    const run = practiceRun({ card, preview })
    expect(run.intervals.every((interval) => interval.pretend === true)).toBe(true)
    expect(run.countsTowardStats).toBe(false)
    expect(PRACTICE_COUNTS_TOWARD_STATS).toBe(false)
  })

  it('points at the real action instead of pretending to be a shortcut', () => {
    expect(practiceRun({ card, preview }).realAction).toBe('review')
  })
})
