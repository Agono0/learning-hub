import { describe, expect, it } from 'vitest'
import { bestHours, compareWithPrevious, perDaySeries, periodTotals } from '../src/focus/stats'
import { monthKeyFor, weekStartFor } from '../src/focus/stats-rules'

const rec = (localDate: string, minutes: number, startHour = 9) => ({
  startedAt: `${localDate}T${String(startHour).padStart(2, '0')}:00:00`,
  endedAt: `${localDate}T${String(startHour).padStart(2, '0')}:${String(Math.min(59, minutes)).padStart(2, '0')}:00`,
  localDate,
  focusedSeconds: minutes * 60,
})

const INPUT = { todayKey: '2026-11-29', firstDayOfWeek: 1 } // Sunday, week starts Monday

describe('period totals (AMB-902 rules 1-3)', () => {
  const records = [
    rec('2026-11-29', 30), // today
    rec('2026-11-25', 60), // same week (Mon 23 - Sun 29)
    rec('2026-11-22', 45), // previous week, same month
    rec('2026-10-31', 90), // previous month
  ]
  it('counts focused minutes only, per period', () => {
    const t = periodTotals(records, INPUT)
    expect(t.todayMinutes).toBe(30)
    expect(t.weekMinutes).toBe(90)
    expect(t.monthMinutes).toBe(135)
    expect(t.weekStartsOn).toBe(1)
  })

  it('honors a different configured first day of week', () => {
    const sunday = periodTotals(records, { ...INPUT, firstDayOfWeek: 7 })
    // Week starts Sun 22: 45 + 60 + 30 all inside Sun 22..Sat 28? Nov 29 is
    // the START of the next Sunday week, so only today counts.
    expect(sunday.weekMinutes).toBe(30)
  })
})

describe('boundary rules (AMB-907)', () => {
  it('week starts follow the configured first day', () => {
    expect(weekStartFor('2026-11-29', 1)).toBe('2026-11-23') // Sunday, Monday start
    expect(weekStartFor('2026-11-29', 7)).toBe('2026-11-29') // Sunday start
    expect(weekStartFor('2026-11-29', 6)).toBe('2026-11-28') // Saturday start
  })
  it('month buckets follow the stored local date', () => {
    expect(monthKeyFor('2026-11-01')).toBe('2026-11')
  })
})

describe('per-day series (rule 3)', () => {
  it('fills empty days with zero and flags nothing crossed', () => {
    const series = perDaySeries([rec('2026-11-28', 20)], { ...INPUT, days: 3 })
    expect(series.map((p) => p.minutes)).toEqual([0, 20, 0])
    expect(series.map((p) => p.date)).toEqual(['2026-11-27', '2026-11-28', '2026-11-29'])
    expect(series.every((p) => !p.crossedMidnight)).toBe(true)
  })
})

describe('best hours (rule 4)', () => {
  it('reports minutes and the session count behind each hour', () => {
    const records = [rec('2026-11-20', 30, 9), rec('2026-11-21', 60, 9), rec('2026-11-22', 15, 21)]
    const bands = bestHours(records, INPUT)
    expect(bands[0]).toEqual({ hour: 9, minutes: 90, sessions: 2 })
    expect(bands[1]).toEqual({ hour: 21, minutes: 15, sessions: 1 })
  })

  it('ignores sessions older than 90 days', () => {
    const bands = bestHours([rec('2026-01-01', 45, 8)], INPUT)
    expect(bands).toEqual([])
  })
})

describe('period comparison (rule 5)', () => {
  it('shows delta in minutes and percent, flagging sparse previous periods', () => {
    const records = [
      rec('2026-11-28', 60),
      rec('2026-11-27', 60),
      rec('2026-11-20', 30),
      rec('2026-11-19', 30),
      rec('2026-11-18', 30),
      rec('2026-11-17', 30),
    ]
    const cmp = compareWithPrevious(records, { ...INPUT, periodDays: 7 })
    expect(cmp.currentMinutes).toBe(120)
    expect(cmp.previousMinutes).toBe(120)
    expect(cmp.deltaMinutes).toBe(0)
    expect(cmp.deltaPercent).toBe(0)
    expect(cmp.previousSparse).toBe(false)
  })

  it('marks previous periods with under 3 sessions as sparse', () => {
    const cmp = compareWithPrevious([rec('2026-11-28', 60), rec('2026-11-20', 30)], {
      ...INPUT,
      periodDays: 7,
    })
    expect(cmp.previousSparse).toBe(true)
  })

  it('returns null percent when the previous period had no focus', () => {
    const cmp = compareWithPrevious([rec('2026-11-28', 60)], { ...INPUT, periodDays: 7 })
    expect(cmp.deltaPercent).toBeNull()
  })
})
