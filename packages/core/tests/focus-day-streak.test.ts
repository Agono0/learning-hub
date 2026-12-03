import { describe, expect, it } from 'vitest'
import { computeDayStreak as computeStreak, weeklyGoalProgress } from '../src/focus/day-streak'

const rec = (localDate: string, minutes: number) => ({
  localDate,
  focusedSeconds: minutes * 60,
})

describe('record-based study streak (AMB-903)', () => {
  it('counts days reaching the minimum (rule 1)', () => {
    const records = [rec('2026-11-27', 5), rec('2026-11-28', 15), rec('2026-11-29', 20)]
    const s = computeStreak(records, { todayKey: '2026-11-29' })
    expect(s.current).toBe(2) // 27th (5 min) does not count at the 10 min default
    expect(s.countsToday).toBe(true)
  })

  it('respects a custom minimum', () => {
    const records = [rec('2026-11-28', 5), rec('2026-11-29', 5)]
    const s = computeStreak(records, { todayKey: '2026-11-29', minimumMinutes: 5 })
    expect(s.current).toBe(2)
  })

  it('rest days keep the streak alive without counting (rule 2)', () => {
    // 2026-11-28 is a Saturday (ISO 6).
    const records = [rec('2026-11-27', 30), rec('2026-11-29', 30)]
    const s = computeStreak(records, { todayKey: '2026-11-29', restDays: [6] })
    expect(s.current).toBe(2)
  })

  it('a gap of more than one day resets current and keeps longest (rule 7)', () => {
    const records = [
      rec('2026-11-10', 30),
      rec('2026-11-11', 30),
      rec('2026-11-12', 30),
      rec('2026-11-28', 30),
    ]
    const s = computeStreak(records, { todayKey: '2026-11-29' })
    expect(s.current).toBe(1) // yesterday only; today has no session
    expect(s.longest).toBe(3)
    expect(s.longestFrom).toBe('2026-11-10')
    expect(s.longestTo).toBe('2026-11-12')
  })

  it('corrections change the streak because it derives from records (rule 4)', () => {
    const before = computeStreak([rec('2026-11-28', 30), rec('2026-11-29', 30)], {
      todayKey: '2026-11-29',
    })
    const after = computeStreak([rec('2026-11-28', 5), rec('2026-11-29', 30)], {
      todayKey: '2026-11-29',
    })
    expect(before.current).toBe(2)
    expect(after.current).toBe(1)
  })

  it('time zone moves never rewrite stored local dates (rule 5)', () => {
    // The viewer is "today" in a different zone; stored dates stand.
    const records = [rec('2026-11-27', 30), rec('2026-11-28', 30)]
    const s = computeStreak(records, { todayKey: '2026-11-29' })
    expect(s.current).toBe(2)
    expect(s.countsToday).toBe(false)
  })
})

describe('weekly goal (rule 3)', () => {
  it('sums the current week against the target', () => {
    const records = [rec('2026-11-25', 100), rec('2026-11-29', 60), rec('2026-11-22', 200)]
    const p = weeklyGoalProgress(records, {
      todayKey: '2026-11-29',
      firstDayOfWeek: 1,
      goalMinutes: 150,
    })
    expect(p.minutes).toBe(160)
    expect(p.complete).toBe(true)
  })
})
