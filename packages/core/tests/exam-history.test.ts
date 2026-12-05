/** Exam history: timeline and heatmap (spec 24/31 ARE-282, ARE-283). */
import { describe, expect, it } from 'vitest'
import {
  buildExamHeatmap,
  buildExamTimeline,
  buildResumeOffers,
  heatmapWeeks,
  type ExamHistoryRow,
} from '../src/exam-profiles'

const row = (over: Partial<ExamHistoryRow> & { id: number }): ExamHistoryRow => ({
  profileId: 1,
  status: 'submitted',
  startedAt: '2026-11-30T10:00:00.000Z',
  submittedAt: '2026-11-30T11:00:00.000Z',
  fraction: 0.5,
  passed: true,
  ...over,
})

describe('buildExamTimeline (ARE-282)', () => {
  it('lists newest first and groups by month', () => {
    const months = buildExamTimeline([
      row({ id: 1, startedAt: '2026-10-05T09:00:00Z', submittedAt: '2026-10-05T10:00:00Z' }),
      row({ id: 2, startedAt: '2026-11-30T09:00:00Z', submittedAt: '2026-11-30T10:00:00Z' }),
    ])
    expect(months.map((m) => m.month)).toEqual(['2026-11', '2026-10'])
    expect(months[0]!.events.map((e) => [e.attemptId, e.kind])).toEqual([
      [2, 'submitted'],
      [2, 'started'],
    ])
  })

  it('puts a close above its start when both share an instant', () => {
    const at = '2026-11-30T09:00:00Z'
    const [m] = buildExamTimeline([row({ id: 1, startedAt: at, submittedAt: at })])
    expect(m!.events.map((e) => e.kind)).toEqual(['submitted', 'started'])
  })

  it('buckets by the reader day, not UTC', () => {
    // 23:30 UTC on Nov 30 is already Dec 1 for a reader at UTC+2 (getTimezoneOffset -120).
    const rows = [
      row({
        id: 1,
        startedAt: '2026-11-30T23:30:00Z',
        submittedAt: null,
        status: 'running',
        fraction: null,
        passed: null,
      }),
    ]
    expect(buildExamTimeline(rows, { offsetMinutes: 0 })[0]!.month).toBe('2026-11')
    const local = buildExamTimeline(rows, { offsetMinutes: -120 })
    expect(local[0]!.month).toBe('2026-12')
    expect(local[0]!.events[0]!.day).toBe('2026-12-01')
  })

  it('filters by profile and by event kind', () => {
    const rows = [row({ id: 1, profileId: 1 }), row({ id: 2, profileId: 2, status: 'expired' })]
    const only2 = buildExamTimeline(rows, { profileId: 2 })
    expect(only2.flatMap((m) => m.events.map((e) => e.attemptId))).toEqual([2, 2])
    const expired = buildExamTimeline(rows, { kinds: ['expired'] })
    expect(expired.flatMap((m) => m.events.map((e) => e.kind))).toEqual(['expired'])
  })

  it('shows a running sitting as started only, with no score', () => {
    const [m] = buildExamTimeline([
      row({ id: 3, status: 'running', submittedAt: null, fraction: null, passed: null }),
    ])
    expect(m!.events).toHaveLength(1)
    expect(m!.events[0]).toMatchObject({ kind: 'started', fraction: null, passed: null })
  })

  it('skips a row whose instant is unreadable rather than inventing one', () => {
    const out = buildExamTimeline([
      row({ id: 4, startedAt: 'not a date', submittedAt: null, status: 'running' }),
    ])
    expect(out).toEqual([])
  })

  it('is empty for no rows', () => {
    expect(buildExamTimeline([])).toEqual([])
  })
})

describe('buildExamHeatmap (ARE-283)', () => {
  const now = Date.parse('2026-12-02T12:00:00Z')
  const started = (id: number, iso: string) => row({ id, startedAt: iso })

  it('counts sittings per day over a window ending today', () => {
    const map = buildExamHeatmap(
      [
        started(1, '2026-12-02T08:00:00Z'),
        started(2, '2026-12-02T09:00:00Z'),
        started(3, '2026-12-01T09:00:00Z'),
      ],
      { nowMs: now, days: 7 },
    )
    expect(map.cells).toHaveLength(7)
    expect(map.cells[6]).toMatchObject({ day: '2026-12-02', count: 2, level: 4 })
    expect(map.cells[5]).toMatchObject({ day: '2026-12-01', count: 1, level: 2 })
    expect(map.total).toBe(3)
    expect(map.max).toBe(2)
  })

  it('has a table twin listing only active days, newest first', () => {
    const map = buildExamHeatmap(
      [started(1, '2026-11-28T08:00:00Z'), started(2, '2026-12-02T08:00:00Z')],
      { nowMs: now, days: 10 },
    )
    expect(map.table).toEqual([
      { day: '2026-12-02', count: 1 },
      { day: '2026-11-28', count: 1 },
    ])
  })

  it('uses the reader day for both the window and the cells', () => {
    // 23:30 UTC Dec 2 is Dec 3 at UTC+2: today is Dec 3 and the sitting is on it.
    const map = buildExamHeatmap([started(1, '2026-12-02T23:30:00Z')], {
      nowMs: Date.parse('2026-12-02T23:45:00Z'),
      offsetMinutes: -120,
      days: 3,
    })
    expect(map.cells.map((c) => c.day)).toEqual(['2026-12-01', '2026-12-02', '2026-12-03'])
    expect(map.cells[2]).toMatchObject({ day: '2026-12-03', count: 1 })
  })

  it('marks exam days inside the window only', () => {
    const map = buildExamHeatmap([], {
      nowMs: now,
      days: 5,
      examDays: ['2026-12-01', '2026-06-01', '2026-12-01'],
    })
    expect(map.examDays).toEqual(['2026-12-01'])
  })

  it('drops sittings outside the window from the counts', () => {
    const map = buildExamHeatmap([started(1, '2025-01-01T00:00:00Z')], { nowMs: now, days: 30 })
    expect(map.total).toBe(0)
    expect(map.max).toBe(0)
    expect(map.cells.every((c) => c.level === 0)).toBe(true)
  })

  it('clamps the window to 1..366 days', () => {
    expect(buildExamHeatmap([], { nowMs: now, days: 0 }).cells).toHaveLength(1)
    expect(buildExamHeatmap([], { nowMs: now, days: 9999 }).cells).toHaveLength(366)
  })

  it('labels the scale with non-decreasing upper bounds ending at the max', () => {
    const rows = Array.from({ length: 8 }, (_, i) => started(i + 1, '2026-12-02T08:00:00Z'))
    const { levels, max } = buildExamHeatmap(rows, { nowMs: now, days: 3 })
    expect(levels).toEqual([2, 4, 6, 8])
    expect(levels[3]).toBe(max)
  })
})

describe('heatmapWeeks', () => {
  const cells = buildExamHeatmap([], { nowMs: Date.parse('2026-12-02T12:00:00Z'), days: 10 }).cells

  it('makes every week exactly seven slots', () => {
    for (const start of [0, 1, 6] as const) {
      for (const week of heatmapWeeks(cells, start)) expect(week).toHaveLength(7)
    }
  })

  it('pads the first week so the first cell sits on its weekday', () => {
    // 2026-11-23 is a Monday. With a Monday start it is slot 0; with a Sunday start, slot 1.
    expect(cells[0]!.day).toBe('2026-11-23')
    expect(heatmapWeeks(cells, 1)[0]![0]!.day).toBe('2026-11-23')
    expect(heatmapWeeks(cells, 0)[0]![0]).toBeNull()
    expect(heatmapWeeks(cells, 0)[0]![1]!.day).toBe('2026-11-23')
  })

  it('keeps every cell exactly once', () => {
    const flat = heatmapWeeks(cells, 6)
      .flat()
      .filter((c) => c !== null)
    expect(flat.map((c) => c!.day)).toEqual(cells.map((c) => c.day))
  })
})

describe('buildResumeOffers (ARE-237)', () => {
  const now = Date.parse('2026-12-02T12:00:00Z')
  const open = (id: number, startedAt: string, endsAt: string) => ({
    id,
    profileId: 1,
    startedAt,
    endsAt,
  })

  it('reports the time left on the server clock', () => {
    const [o] = buildResumeOffers([open(1, '2026-12-02T11:00:00Z', '2026-12-02T12:30:00Z')], now)
    expect(o).toMatchObject({ attemptId: 1, remainingMs: 30 * 60_000, overdue: false })
  })

  it('marks a sitting whose end passed as overdue with zero left, never negative', () => {
    const [o] = buildResumeOffers([open(1, '2026-12-02T09:00:00Z', '2026-12-02T10:00:00Z')], now)
    expect(o).toMatchObject({ remainingMs: 0, overdue: true })
  })

  it('treats the exact end instant as overdue', () => {
    const [o] = buildResumeOffers([open(1, '2026-12-02T11:00:00Z', '2026-12-02T12:00:00Z')], now)
    expect(o!.overdue).toBe(true)
  })

  it('puts sittings with time left first, then newest start first', () => {
    const offers = buildResumeOffers(
      [
        open(1, '2026-12-02T09:00:00Z', '2026-12-02T10:00:00Z'),
        open(2, '2026-12-02T10:30:00Z', '2026-12-02T13:00:00Z'),
        open(3, '2026-12-02T11:30:00Z', '2026-12-02T14:00:00Z'),
      ],
      now,
    )
    expect(offers.map((o) => o.attemptId)).toEqual([3, 2, 1])
  })

  it('skips a row with an unreadable end rather than offering a sitting with no clock', () => {
    expect(buildResumeOffers([open(1, '2026-12-02T09:00:00Z', 'soon')], now)).toEqual([])
  })

  it('is empty for no open sittings', () => {
    expect(buildResumeOffers([], now)).toEqual([])
  })
})
