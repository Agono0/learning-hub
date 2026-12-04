/**
 * The weekly review and the week view read the same records as /metrics (AMB-904, AMB-1805).
 * The numbers must be the ones /api/metrics/focus prints for the same range, including the
 * rounding: totals are summed from stored seconds and rounded once, never per session.
 */
import { describe, expect, it } from 'vitest'
import { periodTotals, perDaySeries } from '@learning-hub/core/focus/stats'
import {
  buildWeeklyReview,
  defaultReviewSchedule,
  dueReviewWeek,
  sessionsFromRecords,
  shouldPrompt,
  suggestionKey,
} from '@learning-hub/core/focus/weekly-review'
import { weekView } from '@learning-hub/core/focus/plan-handoff/weekly-view'

const record = (localDate: string, time: string, focusedSeconds: number, blockId?: string) => ({
  startedAt: `${localDate}T${time}:00+02:00`,
  endedAt: `${localDate}T${time}:59+02:00`,
  localDate,
  focusedSeconds,
  ...(blockId ? { blockId } : {}),
})

// Monday 23 Nov to Sunday 29 Nov 2026. Three 40 second sessions on one day print 2 minutes, not 3.
const records = [
  record('2026-11-23', '09:00', 40),
  record('2026-11-23', '09:10', 40),
  record('2026-11-23', '09:20', 40),
  record('2026-11-24', '10:00', 25 * 60, 'b1'),
  record('2026-11-26', '20:00', 30 * 60),
  record('2026-11-30', '08:00', 50 * 60), // next week, must not count
]

describe('weekly review parity with /metrics', () => {
  const week = { week: '2026-11-23', to: '2026-11-29' }
  const review = buildWeeklyReview(week.week, sessionsFromRecords(records, week))

  it('prints the same week minutes as /api/metrics/focus', () => {
    const totals = periodTotals(records, { todayKey: '2026-11-29', firstDayOfWeek: 1 })
    expect(review.numbers.minutes).toBe(totals.weekMinutes)
    expect(review.numbers.sessions).toBe(5)
    expect(review.numbers.activeDays).toBe(3)
  })

  it('matches the per-day series for each day of the range', () => {
    const series = perDaySeries(records, { todayKey: '2026-11-29', firstDayOfWeek: 1, days: 7 })
    const rows = weekView({ firstDay: week.week, blocks: [], sessions: records })
    expect(rows.map((row) => row.focusedMinutes)).toEqual(series.map((point) => point.minutes))
  })

  it('is due from the first day of the week at 18:00, about the week that ended', () => {
    const schedule = defaultReviewSchedule(1)
    expect(dueReviewWeek(new Date(2026, 10, 30, 18, 0, 0), schedule)).toEqual(week)
    expect(dueReviewWeek(new Date(2026, 11, 2, 9, 0, 0), schedule)).toEqual(week)
    expect(dueReviewWeek(new Date(2026, 10, 30, 10, 0, 0), schedule)).toEqual({
      week: '2026-11-16',
      to: '2026-11-22',
    })
  })

  it('shows the short form with no suggestions under three sessions', () => {
    const sparse = buildWeeklyReview(week.week, sessionsFromRecords(records.slice(3, 5), week))
    expect(sparse.short).toBe(true)
    expect(sparse.suggestions).toEqual([])
  })

  it('keeps a skipped week quiet and asks about the next one', () => {
    expect(shouldPrompt(week.week, [{ week: week.week, skipped: true }], [])).toBe(false)
    expect(shouldPrompt('2026-11-30', [{ week: week.week, skipped: true }], [])).toBe(true)
  })

  it('suggestions carry catalog keys, so a screen never prints a typed sentence', () => {
    for (const suggestion of review.suggestions) {
      expect(suggestionKey(suggestion.id)).toMatch(/^focWeek\.suggest\./)
    }
  })
})

describe('planned versus done week view', () => {
  const rows = weekView({
    firstDay: '2026-11-23',
    blocks: [
      { date: '2026-11-24', minutes: 30, status: 'done', actualSeconds: 1500 },
      { date: '2026-11-24', minutes: 30, status: null },
      { date: '2026-11-25', minutes: 45 },
    ],
    sessions: records,
  })

  it('has seven rows with zeros on an empty day', () => {
    expect(rows).toHaveLength(7)
    expect(rows[6]).toMatchObject({
      day: '2026-11-29',
      plannedMinutes: 0,
      focusedMinutes: 0,
      completedBlocks: 0,
      unplannedMinutes: 0,
    })
  })

  it('counts planned minutes and done blocks, and marks unplanned inside the total', () => {
    expect(rows[1]).toMatchObject({
      plannedMinutes: 60,
      completedBlocks: 1,
      focusedMinutes: 25,
      unplannedMinutes: 0,
    })
    expect(rows[0]).toMatchObject({ focusedMinutes: 2, unplannedMinutes: 2 })
    for (const row of rows) expect(row.focusedMinutes).toBeGreaterThanOrEqual(row.unplannedMinutes)
  })

  it('carries no percentage and no grade', () => {
    for (const row of rows) {
      expect(Object.keys(row).sort()).toEqual([
        'completedBlocks',
        'day',
        'focusedMinutes',
        'plannedMinutes',
        'unplannedMinutes',
      ])
    }
  })
})
