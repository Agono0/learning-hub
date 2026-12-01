import { describe, expect, it } from 'vitest'
import {
  SHARE_FROM_STATS,
  STATS_WEEKS,
  canShareFromStats,
  statsCsv,
  weeklyStats,
  weeklyTotal,
  withoutDocument,
  type ReadingSession,
} from '../src/reading/stats'

const NOW = new Date('2026-12-02T10:00:00.000Z')

function session(over: Partial<ReadingSession> = {}): ReadingSession {
  return {
    sourceId: 1,
    startedAt: '2026-12-01T19:00:00.000Z',
    seconds: 1800,
    pages: 12,
    finished: false,
    ...over,
  }
}

describe('reading statistics (BMK-006)', () => {
  it('shows twelve weeks, oldest first, with the empty weeks kept', () => {
    const rows = weeklyStats([session()], { now: NOW })
    expect(rows).toHaveLength(STATS_WEEKS)
    expect(rows[rows.length - 1]).toEqual({
      weekStart: '2026-11-30',
      minutes: 30,
      pages: 12,
      finished: 0,
    })
    expect(rows[0]?.weekStart).toBe('2026-09-14')
    expect(rows.filter((r) => r.minutes === 0)).toHaveLength(STATS_WEEKS - 1)
  })

  it('counts a session in the week it started, and nothing outside the window', () => {
    const rows = weeklyStats(
      [
        session({ startedAt: '2026-11-24T19:00:00.000Z', seconds: 600, pages: 4 }),
        session({ startedAt: '2026-01-05T19:00:00.000Z', seconds: 9000, pages: 90 }),
      ],
      { now: NOW },
    )
    expect(rows[rows.length - 2]).toMatchObject({ weekStart: '2026-11-23', minutes: 10, pages: 4 })
    expect(rows.reduce((n, r) => n + r.minutes, 0)).toBe(10)
  })

  it('the totals match what the goal card counts, because both sum the same sessions', () => {
    const sessions = [
      session(),
      session({ startedAt: '2026-11-30T08:00:00.000Z', seconds: 300, pages: 3 }),
    ]
    const rows = weeklyStats(sessions, { now: NOW })
    expect(weeklyTotal(rows, 'minutes')).toBe(35)
    expect(weeklyTotal(rows, 'pages')).toBe(15)
  })

  it('has no way to share from this view', () => {
    expect(SHARE_FROM_STATS).toBe(false)
    expect(canShareFromStats()).toBe(false)
  })

  it('exports a CSV the reader can open anywhere', () => {
    const csv = statsCsv(weeklyStats([session()], { now: NOW }))
    const lines = csv.trimEnd().split('\n')
    expect(lines[0]).toBe('week,minutes,pages,finished')
    expect(lines).toHaveLength(STATS_WEEKS + 1)
    expect(lines[lines.length - 1]).toBe('2026-11-30,30,12,0')
  })

  it('a deleted document keeps its counts unless the reader chose to drop them', () => {
    const sessions = [session(), session({ sourceId: 2, seconds: 600, pages: 5 })]
    const kept = withoutDocument(sessions, 1, { keepCounts: true })
    expect(kept).toHaveLength(2)
    expect(weeklyStats(kept, { now: NOW }).at(-1)?.minutes).toBe(40)
    const dropped = withoutDocument(sessions, 1, { keepCounts: false })
    expect(weeklyStats(dropped, { now: NOW }).at(-1)?.minutes).toBe(10)
  })
})
