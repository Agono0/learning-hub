import { describe, expect, it } from 'vitest'
import { buildLedger, type StoredDay } from '../src/planner/day-ledger'

const base = {
  today: '2026-12-02', // Wednesday
  focusByDay: {},
  reviewsByDay: {},
  plannedByWeekday: [0, 30, 30, 30, 30, 30, 0],
  restDay: 0,
}
const row = (over: Partial<StoredDay>): StoredDay => ({
  day: '2026-11-30',
  plannedMinutes: 0,
  doneMinutes: 0,
  reviewsDone: 0,
  closeStatus: null,
  closePrompt: null,
  closeAnswer: null,
  closedAt: null,
  ...over,
})

describe('buildLedger', () => {
  it('counts days nobody opened the planner from the weekly template', () => {
    const l = buildLedger({ ...base, trackingSince: '2026-11-28', stored: [] })
    // Sat 28 (0 in template), Sun 29 (rest), Mon 30, Tue Dec 1, Wed Dec 2.
    expect(l.snapshots.map((s) => [s.dayKey, s.plannedMinutes])).toEqual([
      ['2026-11-28', 0],
      ['2026-11-29', 0],
      ['2026-11-30', 30],
      ['2026-12-01', 30],
      ['2026-12-02', 30],
    ])
  })
  it('raises done and reviews from totals and never lowers a stored number', () => {
    const l = buildLedger({
      ...base,
      trackingSince: '2026-11-30',
      stored: [row({ plannedMinutes: 45, doneMinutes: 50 })],
      focusByDay: { '2026-11-30': 20 },
      reviewsByDay: { '2026-11-30': 7 },
    })
    expect(l.snapshots[0]).toEqual({
      dayKey: '2026-11-30',
      plannedMinutes: 45,
      doneMinutes: 50,
      reviewsDone: 7,
    })
  })
  it('does not invent days before tracking started', () => {
    const l = buildLedger({ ...base, trackingSince: '2026-12-02', stored: [] })
    expect(l.snapshots).toHaveLength(1)
  })
  it('returns close records newest first and skips unclosed rows', () => {
    const l = buildLedger({
      ...base,
      trackingSince: '2026-11-30',
      stored: [
        row({
          day: '2026-11-30',
          closeStatus: 'closed',
          closePrompt: 'a',
          closeAnswer: 'ok',
          closedAt: 'x',
        }),
        row({ day: '2026-12-01', closeStatus: 'skipped', closePrompt: 'b', closedAt: 'y' }),
        row({ day: '2026-12-02' }),
      ],
    })
    expect(l.records.map((r) => r.dayKey)).toEqual(['2026-12-01', '2026-11-30'])
    expect(l.records[1]?.answer).toBe('ok')
  })
})
