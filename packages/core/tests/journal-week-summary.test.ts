import { describe, expect, it } from 'vitest'
import { aggregateWeek, weeklyPrompts, type WeekData } from '../src'

/**
 * `aggregateWeek` builds the weekly panel the journal page shows. It is the only place the four
 * sources (reviews, XP, focus sessions, habit logs) plus the mood column become one shape, and
 * nothing named it in a test before this file.
 */
const WEEK = '2026-11-30'
const empty: WeekData = {
  dailyReviews: [],
  xpDaily: [],
  focusSessions: [],
  habitLogs: [],
  journalEntries: [],
}

const data = (patch: Partial<WeekData> = {}): WeekData => ({ ...empty, ...patch })

describe('aggregateWeek shape', () => {
  it('always returns seven days, zero-filled, even from no data at all', () => {
    const week = aggregateWeek(WEEK, data())
    expect(week.days).toHaveLength(7)
    expect(week.days.map((d) => d.date)).toEqual([
      '2026-11-30',
      '2026-12-01',
      '2026-12-02',
      '2026-12-03',
      '2026-12-04',
      '2026-12-05',
      '2026-12-06',
    ])
    for (const day of week.days) {
      expect(day).toMatchObject({ reviews: 0, xp: 0, focusMinutes: 0, habitsDone: 0, mood: null })
    }
    expect(week.totals).toEqual({ reviews: 0, xp: 0, focusMinutes: 0, habitsDone: 0 })
    expect(week.moodAvg).toBeNull()
  })

  it('keeps the week start to its day and carries that week prompts', () => {
    const week = aggregateWeek(`${WEEK}T13:45:00Z`, data())
    expect(week.weekStart).toBe(WEEK)
    expect(week.prompts).toEqual(weeklyPrompts(WEEK))
  })

  it('places each source on its own day instead of summing them into one', () => {
    const week = aggregateWeek(
      WEEK,
      data({
        dailyReviews: [{ day: '2026-12-01', reviews: 4 }],
        xpDaily: [{ day: '2026-12-02', xp: 55 }],
        journalEntries: [{ date: '2026-12-03T21:10:00Z', mood: 4 }],
      }),
    )
    const byDate = new Map(week.days.map((d) => [d.date, d]))
    expect(byDate.get('2026-12-01')?.reviews).toBe(4)
    expect(byDate.get('2026-12-02')?.xp).toBe(55)
    expect(byDate.get('2026-12-03')?.mood).toBe(4)
    expect(byDate.get('2026-12-04')).toMatchObject({ reviews: 0, xp: 0, mood: null })
  })

  it('ignores rows that fall outside the seven days', () => {
    const week = aggregateWeek(
      WEEK,
      data({
        dailyReviews: [{ day: '2026-11-29', reviews: 9 }],
        xpDaily: [{ day: '2026-12-07', xp: 99 }],
      }),
    )
    expect(week.totals.reviews).toBe(0)
    expect(week.totals.xp).toBe(0)
  })
})

describe('aggregateWeek focus minutes', () => {
  it('counts only completed sessions', () => {
    const week = aggregateWeek(
      WEEK,
      data({
        focusSessions: [
          { startedAt: '2026-12-01T09:00:00Z', actualMinutes: 25, completed: true },
          { startedAt: '2026-12-01T10:00:00Z', actualMinutes: 30, completed: false },
        ],
      }),
    )
    expect(week.days.find((d) => d.date === '2026-12-01')?.focusMinutes).toBe(25)
  })

  it('adds several sessions on one day and never counts negative minutes', () => {
    const week = aggregateWeek(
      WEEK,
      data({
        focusSessions: [
          { startedAt: '2026-12-02T08:00:00Z', actualMinutes: 20, completed: true },
          { startedAt: '2026-12-02T09:00:00Z', actualMinutes: 15.4, completed: true },
          { startedAt: '2026-12-02T10:00:00Z', actualMinutes: -40, completed: true },
          { startedAt: '2026-12-02T11:00:00Z', completed: true },
        ],
      }),
    )
    // 20 + 15.4 + 0 + 0, rounded once at the end.
    expect(week.days.find((d) => d.date === '2026-12-02')?.focusMinutes).toBe(35)
  })
})

describe('aggregateWeek totals and mood average', () => {
  it('totals are the sum of the seven day rows, not of the raw input', () => {
    const week = aggregateWeek(
      WEEK,
      data({
        dailyReviews: [
          { day: '2026-11-30', reviews: 3 },
          { day: '2026-12-01', reviews: 2 },
        ],
        xpDaily: [{ day: '2026-11-30', xp: 40 }],
        habitLogs: [{ date: '2026-11-30' }, { date: '2026-11-30' }],
      }),
    )
    expect(week.totals.reviews).toBe(5)
    expect(week.totals.xp).toBe(40)
    expect(week.totals.habitsDone).toBe(2)
    expect(week.totals.focusMinutes).toBe(0)
  })

  it('averages only the days that recorded a mood, rounded to one decimal', () => {
    const week = aggregateWeek(
      WEEK,
      data({
        journalEntries: [
          { date: '2026-11-30', mood: 5 },
          { date: '2026-12-01', mood: 4 },
          { date: '2026-12-02', mood: 4 },
          { date: '2026-12-03', mood: null },
        ],
      }),
    )
    // (5 + 4 + 4) / 3 = 4.333... -> 4.3, and the null day is not a zero.
    expect(week.moodAvg).toBe(4.3)
  })

  it('keeps the last mood recorded for a day that somehow holds two', () => {
    const week = aggregateWeek(
      WEEK,
      data({
        journalEntries: [
          { date: '2026-12-01', mood: 2 },
          { date: '2026-12-01', mood: 5 },
        ],
      }),
    )
    expect(week.days.find((d) => d.date === '2026-12-01')?.mood).toBe(5)
    expect(week.moodAvg).toBe(5)
  })
})
