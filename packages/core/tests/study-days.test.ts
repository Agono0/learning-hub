import { describe, expect, it } from 'vitest'
import { studyDayInZone, totalsByStudyDay } from '../src/planner/study-days'

describe('studyDayInZone', () => {
  it('uses the learner zone, not UTC (Cairo is UTC+2 in winter)', () => {
    // 23:30 UTC on Nov 29 is 01:30 on Nov 30 in Cairo.
    expect(studyDayInZone('2026-11-29T23:30:00Z', 'Africa/Cairo', 0)).toBe('2026-11-30')
    expect(studyDayInZone('2026-11-29T23:30:00Z', 'UTC', 0)).toBe('2026-11-29')
  })
  it('keeps work before the day-start hour on the previous study day', () => {
    expect(studyDayInZone('2026-11-29T23:30:00Z', 'Africa/Cairo', 4)).toBe('2026-11-29')
    expect(studyDayInZone('2026-11-30T02:30:00Z', 'Africa/Cairo', 4)).toBe('2026-11-30')
  })
  it('ignores an invalid boundary hour', () => {
    expect(studyDayInZone('2026-11-30T10:00:00Z', 'UTC', 99)).toBe('2026-11-30')
  })
})

describe('totalsByStudyDay', () => {
  it('sums per day and drops bad rows', () => {
    const t = totalsByStudyDay(
      [
        { at: '2026-11-29T23:30:00Z', amount: 20 },
        { at: '2026-11-30T08:00:00Z', amount: 25 },
        { at: 'nope', amount: 5 },
        { at: '2026-11-30T09:00:00Z', amount: Number.NaN },
      ],
      'Africa/Cairo',
      0,
    )
    expect(t).toEqual({ '2026-11-30': 45 })
  })
})
