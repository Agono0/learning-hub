/**
 * Spec 10.61 SAH-001 and SAH-002 — reviewing ahead of schedule.
 *
 * The rules under test are the four refusals plus the two accounting facts an early grade has to
 * tell the truth about: its interval counts from the review moment, and it is the same scheduler
 * call the real grade writes.
 */
import { describe, expect, it } from 'vitest'
import {
  AHEAD_WINDOW_MAX_DAYS,
  AHEAD_WINDOW_MIN_DAYS,
  aheadDayKey,
  aheadPriceValues,
  daysPulled,
  isAheadOffered,
  isAheadWindowValid,
  planAheadSession,
  selectAheadCards,
  summarizeAheadDays,
  type AheadCandidate,
} from '../src/review/ahead'
import { previewGrades } from '../src/fsrs'

const NOW = new Date('2026-12-03T09:00:00.000Z')

function card(id: number, dueIso: string, extra: Partial<AheadCandidate> = {}): AheadCandidate {
  return { id, due: dueIso, learningStep: 0, ...extra }
}

describe('the offer exists only on an empty queue', () => {
  it('is offered at zero due and not at one', () => {
    expect(isAheadOffered(0)).toBe(true)
    expect(isAheadOffered(1)).toBe(false)
    expect(isAheadOffered(12)).toBe(false)
  })

  it('refuses to plan while the queue still has cards, even with cards in the window', () => {
    const result = planAheadSession({
      rows: [card(1, '2026-12-04T09:00:00.000Z')],
      now: NOW,
      windowDays: 3,
      dueCount: 1,
    })
    expect(result).toEqual({ ok: false, reason: 'queue_not_empty' })
  })
})

describe('the window is stated and bounded', () => {
  it('accepts whole days inside the bounds only', () => {
    expect(isAheadWindowValid(AHEAD_WINDOW_MIN_DAYS)).toBe(true)
    expect(isAheadWindowValid(AHEAD_WINDOW_MAX_DAYS)).toBe(true)
    expect(isAheadWindowValid(0)).toBe(false)
    expect(isAheadWindowValid(AHEAD_WINDOW_MAX_DAYS + 1)).toBe(false)
    expect(isAheadWindowValid(2.5)).toBe(false)
    expect(isAheadWindowValid(Number.NaN)).toBe(false)
  })

  it('refuses an out-of-bounds window instead of clamping it', () => {
    const rows = [card(1, '2026-12-04T09:00:00.000Z')]
    expect(planAheadSession({ rows, now: NOW, windowDays: 0, dueCount: 0 })).toEqual({
      ok: false,
      reason: 'bad_window',
    })
    expect(planAheadSession({ rows, now: NOW, windowDays: 30, dueCount: 0 })).toEqual({
      ok: false,
      reason: 'bad_window',
    })
  })

  it('takes cards inside the window and leaves the rest alone', () => {
    const rows = [
      card(1, '2026-12-04T09:00:00.000Z'),
      card(2, '2026-12-06T08:00:00.000Z'),
      card(3, '2026-12-07T08:00:00.000Z'),
    ]
    expect(selectAheadCards(rows, NOW, 3).map((c) => c.id)).toEqual([1, 2])
    expect(selectAheadCards(rows, NOW, 1).map((c) => c.id)).toEqual([1])
    expect(selectAheadCards(rows, NOW, 7).map((c) => c.id)).toEqual([1, 2, 3])
  })
})

describe('cards already due, mid-learning, suspended or buried never join', () => {
  it('excludes learning-step cards', () => {
    const rows = [
      card(1, '2026-12-04T09:00:00.000Z'),
      card(2, '2026-12-04T10:00:00.000Z', { learningStep: 2 }),
    ]
    expect(selectAheadCards(rows, NOW, 3).map((c) => c.id)).toEqual([1])
  })

  it('excludes cards due now or in the past, which belong to the queue', () => {
    const rows = [
      card(1, '2026-12-03T08:59:59.000Z'),
      card(2, '2026-12-02T09:00:00.000Z'),
      card(3, '2026-12-04T09:00:00.000Z'),
    ]
    expect(selectAheadCards(rows, NOW, 3).map((c) => c.id)).toEqual([3])
  })

  it('excludes suspended and buried cards', () => {
    const rows = [
      card(1, '2026-12-04T09:00:00.000Z', { suspended: true }),
      card(2, '2026-12-04T09:00:00.000Z', { buryUntil: '2026-12-03T20:00:00.000Z' }),
      card(3, '2026-12-04T09:00:00.000Z', { buryUntil: '2026-12-02T20:00:00.000Z' }),
      card(4, '2026-12-04T09:00:00.000Z'),
    ]
    expect(selectAheadCards(rows, NOW, 3).map((c) => c.id)).toEqual([3, 4])
  })

  it('refuses a plan whose window holds nothing', () => {
    expect(
      planAheadSession({
        rows: [card(1, '2026-12-20T09:00:00.000Z')],
        now: NOW,
        windowDays: 3,
        dueCount: 0,
      }),
    ).toEqual({ ok: false, reason: 'nothing_ahead' })
  })
})

describe('the borrowed days are named', () => {
  it('counts whole days pulled, floored at zero', () => {
    expect(daysPulled('2026-12-04T09:00:00.000Z', NOW)).toBe(1)
    expect(daysPulled('2026-12-06T08:00:00.000Z', NOW)).toBe(3)
    expect(daysPulled('2026-12-03T23:00:00.000Z', NOW)).toBe(0)
  })

  it('groups cards by the day they were borrowed from, in order', () => {
    const days = summarizeAheadDays([
      card(1, '2026-12-05T09:00:00.000Z'),
      card(2, '2026-12-04T09:00:00.000Z'),
      card(3, '2026-12-05T11:00:00.000Z'),
    ])
    expect(days).toEqual([
      { day: '2026-12-04', count: 1 },
      { day: '2026-12-05', count: 2 },
    ])
  })

  it('plans a session with the days, the counts and each card pull', () => {
    const result = planAheadSession({
      rows: [card(2, '2026-12-05T09:00:00.000Z'), card(1, '2026-12-04T09:00:00.000Z')],
      now: NOW,
      windowDays: 3,
      dueCount: 0,
    })
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.cards.map((c) => c.id)).toEqual([1, 2])
    expect(result.days).toEqual([
      { day: '2026-12-04', count: 1 },
      { day: '2026-12-05', count: 1 },
    ])
    expect(result.pulledBy).toEqual({ 1: 1, 2: 2 })
    expect(aheadPriceValues(result)).toEqual({
      count: 2,
      windowDays: 3,
      shortestPull: 1,
      longestPull: 2,
    })
  })

  it('gives the same plan twice for the same inputs, ordered by date then id', () => {
    const rows = [card(3, '2026-12-04T09:00:00.000Z'), card(1, '2026-12-04T09:00:00.000Z')]
    const a = planAheadSession({ rows, now: NOW, windowDays: 2, dueCount: 0 })
    const b = planAheadSession({ rows, now: NOW, windowDays: 2, dueCount: 0 })
    expect(a).toEqual(b)
    if (a.ok) expect(a.cards.map((c) => c.id)).toEqual([1, 3])
  })

  it('day keys are UTC days of the instant', () => {
    expect(aheadDayKey(NOW)).toBe('2026-12-03')
  })
})

describe('SAH-002: an early grade is the ordinary scheduler, counted from now', () => {
  const row = {
    id: 1,
    due: '2026-12-06T09:00:00.000Z',
    stability: 12,
    difficulty: 5,
    scheduledDays: 12,
    learningStep: 0,
    reps: 6,
    lapses: 1,
    state: 2,
    lastReview: '2026-11-24T09:00:00.000Z',
  }

  it('previews intervals from the review moment, and the preview is repeatable', async () => {
    const previews = await previewGrades(row, 0.9, { now: NOW })
    expect(previews).toHaveLength(4)
    for (const p of previews) expect(Date.parse(p.dueAt)).toBeGreaterThan(NOW.getTime())
    const again = await previewGrades(row, 0.9, { now: NOW })
    expect(again).toEqual(previews)
  })

  it('schedules from its own moment, so an early easy lands before a due-date easy', async () => {
    const onDueDate = await previewGrades(row, 0.9, { now: new Date(row.due) })
    const early = await previewGrades(row, 0.9, { now: NOW })
    const easyOnDue = onDueDate.find((p) => p.grade === 3)
    const easyEarly = early.find((p) => p.grade === 3)
    expect(easyOnDue).toBeDefined()
    expect(easyEarly).toBeDefined()
    expect(Date.parse(easyEarly!.dueAt)).toBeLessThan(Date.parse(easyOnDue!.dueAt))
  })
})
