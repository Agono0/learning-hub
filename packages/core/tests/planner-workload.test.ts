import { describe, expect, it } from 'vitest'
import {
  canStartTracking,
  dayWorkload,
  findParallelTracking,
  weekTotals,
} from '../src/planner/workload'

describe('PLN-113 workload', () => {
  it('warns when planned exceeds available and does not block', () => {
    const w = dayWorkload(
      '2026-12-02',
      [
        { id: 1, estimateMinutes: 120, trackedMinutes: 30 },
        { id: 2, estimateMinutes: 90, trackedMinutes: 100 },
      ],
      180,
    )
    expect(w).toMatchObject({
      plannedMinutes: 210,
      actualMinutes: 130,
      overByMinutes: 30,
      overcommitted: true,
    })
    expect(w.chips[1]).toMatchObject({ overrun: true })
  })

  it('does not warn at exactly the available time', () => {
    expect(
      dayWorkload('2026-12-02', [{ id: 1, estimateMinutes: 60, trackedMinutes: 0 }], 60)
        .overcommitted,
    ).toBe(false)
  })

  it('counts tasks without an estimate and calls the planned figure a floor', () => {
    const w = dayWorkload('2026-12-02', [{ id: 1, estimateMinutes: null, trackedMinutes: 10 }], 60)
    expect(w.unestimatedTasks).toBe(1)
    expect(w.plannedMinutes).toBe(0)
  })

  it('refuses parallel tracking unless enabled', () => {
    expect(canStartTracking([1], 2, false).allowed).toBe(false)
    expect(canStartTracking([1], 2, true).allowed).toBe(true)
    expect(canStartTracking([1], 1, false).allowed).toBe(true)
    expect(canStartTracking([], 5, false).allowed).toBe(true)
  })

  it('shows the overlap of parallel sessions', () => {
    const r = findParallelTracking([
      { taskId: 1, startedAt: '2026-12-02T09:00:00Z', endedAt: '2026-12-02T10:00:00Z' },
      { taskId: 2, startedAt: '2026-12-02T09:30:00Z', endedAt: '2026-12-02T10:30:00Z' },
      { taskId: 3, startedAt: '2026-12-02T12:00:00Z', endedAt: '2026-12-02T13:00:00Z' },
    ])
    expect(r.overlaps).toEqual([{ a: 1, b: 2, minutes: 30 }])
    expect(r.parallelMinutes).toBe(30)
  })

  it('ignores same-task overlap and bad rows', () => {
    const r = findParallelTracking([
      { taskId: 1, startedAt: '2026-12-02T09:00:00Z', endedAt: '2026-12-02T10:00:00Z' },
      { taskId: 1, startedAt: '2026-12-02T09:30:00Z', endedAt: '2026-12-02T10:30:00Z' },
      { taskId: 2, startedAt: 'nope', endedAt: '2026-12-02T10:30:00Z' },
    ])
    expect(r.overlaps).toEqual([])
  })

  it('weekly totals use a named zone and the chosen week start across a DST change', () => {
    // US spring forward: Sunday 2026-03-08 at 02:00 in America/New_York.
    const sessions = [
      { startedAt: '2026-03-08T04:30:00Z', minutes: 30 }, // Sat 23:30 EST, Mar 7
      { startedAt: '2026-03-08T05:30:00Z', minutes: 20 }, // Sun 00:30 EST, Mar 8
      { startedAt: '2026-03-09T03:30:00Z', minutes: 10 }, // Sun 23:30 EDT, Mar 8
      { startedAt: '2026-03-09T04:30:00Z', minutes: 5 }, //  Mon 00:30 EDT, Mar 9
    ]
    const w = weekTotals(sessions, '2026-03-10', 0, 'America/New_York')
    expect(w.weekStart).toBe('2026-03-08')
    expect(w.perDayMinutes['2026-03-08']).toBe(30)
    expect(w.perDayMinutes['2026-03-09']).toBe(5)
    expect(w.totalMinutes).toBe(35)
    const prev = weekTotals(sessions, '2026-03-07', 0, 'America/New_York')
    expect(prev.perDayMinutes['2026-03-07']).toBe(30)
  })

  it('a Saturday-start week starts on Saturday', () => {
    expect(weekTotals([], '2026-12-02', 6, 'Africa/Cairo').weekStart).toBe('2026-11-28')
  })
})
