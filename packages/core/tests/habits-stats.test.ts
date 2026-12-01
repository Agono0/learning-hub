import { describe, expect, it } from 'vitest'
import {
  HABIT_CSV_COLUMNS,
  NOISE_POINTS,
  NOT_ENOUGH_DATA_KEY,
  STATS_WINDOWS,
  adherence,
  deleteHabit,
  habitCsv,
  longestStreak,
  statsStayLocal,
  trend,
} from '../src/habits/stats'

const scheduled = ['2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04']

describe('habit adherence statistics and export (AMB-305)', () => {
  it('computes adherence from scheduled days, with the counts behind it', () => {
    expect(STATS_WINDOWS).toEqual([7, 30, 90])
    const result = adherence({
      window: 7,
      scheduledDays: scheduled,
      completedDays: ['2026-12-01', '2026-12-03', '2026-12-09'],
      habitAgeDays: 30,
    })
    expect(result.percent).toBe(50)
    expect(result.completed).toBe(2)
    expect(result.scheduled).toBe(4)
    expect(result.notEnoughData).toBe(false)
  })

  it('says not enough data for a habit younger than seven days', () => {
    const result = adherence({
      window: 7,
      scheduledDays: ['2026-12-01'],
      completedDays: ['2026-12-01'],
      habitAgeDays: 3,
    })
    expect(result.notEnoughData).toBe(true)
    expect(result.percent).toBeNull()
    expect(result.messageKey).toBe(NOT_ENOUGH_DATA_KEY)
  })

  it('reports a trend as within noise under five points', () => {
    expect(NOISE_POINTS).toBe(5)
    expect(trend(70, 68)).toEqual({ trend: 'within-noise', delta: 2 })
    expect(trend(80, 70)).toEqual({ trend: 'up', delta: 10 })
    expect(trend(60, 70)).toEqual({ trend: 'down', delta: -10 })
  })

  it('recomputes the longest streak from the entries', () => {
    expect(longestStreak(scheduled, ['2026-12-01', '2026-12-02', '2026-12-04'])).toBe(2)
    expect(longestStreak([], [])).toBe(0)
  })

  it('exports one CSV row per entry', () => {
    const csv = habitCsv([
      {
        habit: 'Read, one page',
        localDate: '2026-12-01',
        state: 'done',
        value: '1',
        source: 'app',
      },
    ])
    const [header, row] = csv.split('\n')
    expect(header).toBe(HABIT_CSV_COLUMNS.join(','))
    expect(row).toBe('"Read, one page",2026-12-01,done,1,app')
  })

  it('keeps statistics on the device unless exported or synced', () => {
    expect(statsStayLocal({ exported: false, syncEnabled: false })).toEqual({ leavesDevice: false })
    expect(statsStayLocal({ exported: true, syncEnabled: false }).leavesDevice).toBe(true)
    expect(statsStayLocal({ exported: false, syncEnabled: true }).leavesDevice).toBe(true)
  })

  it('trashes a deleted habit entries for thirty days under a named entry', () => {
    expect(deleteHabit('Read')).toEqual({ trashDays: 30, trashEntryName: 'Read (deleted)' })
  })
})
