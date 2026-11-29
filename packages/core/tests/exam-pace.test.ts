import { describe, expect, it } from 'vitest'
import { computePace, studyDaysBetween } from '../src/exam-prep/pace'

const lessons = (mins: Array<number | null>, done = 0) =>
  mins.map((m, i) => ({ estMinutes: m, completed: i < done }))

describe('computePace (PLN-121)', () => {
  // 2026-11-29 is a Sunday. Exam on 2026-12-04 (Friday): study days Sun to Thu = 5 without rest day.
  it('gives 120 minutes per day for 600 minutes over 5 study days', () => {
    const r = computePace({
      lessons: lessons([200, 200, 200]),
      today: '2026-11-29',
      examDate: '2026-12-04',
      restDay: null,
      weeklyMinutes: 1400,
    })
    expect(r.studyDaysLeft).toBe(5)
    expect(r.minutesPerDay).toBe(120)
    expect(r.state).toBe('on-pace')
  })
  it('skips the rest day and reports a deficit as a number and a percentage', () => {
    expect(studyDaysBetween('2026-11-29', '2026-12-04', 0)).toBe(4)
    const r = computePace({
      lessons: lessons([200, 200, 200]),
      today: '2026-11-29',
      examDate: '2026-12-04',
      restDay: 0,
      weeklyMinutes: 360, // 60 per study day
    })
    expect(r.minutesPerDay).toBe(150)
    expect(r.capacityPerDay).toBe(60)
    expect(r.state).toBe('behind')
    expect(r.deficitPerDay).toBe(90)
    expect(r.overPercent).toBe(150)
  })
  it('counts lessons without an estimate with the course median', () => {
    const r = computePace({
      lessons: lessons([10, 30, 50, null, null]),
      today: '2026-11-29',
      examDate: '2026-12-09',
      restDay: null,
      weeklyMinutes: 700,
    })
    expect(r.medianMinutes).toBe(30)
    expect(r.estimatedLessons).toBe(2)
    expect(r.remainingMinutes).toBe(150)
  })
  it('lowers the pace when a lesson completes and reports the movement', () => {
    const base = { today: '2026-11-29', examDate: '2026-12-04', restDay: null, weeklyMinutes: 1400 }
    const before = computePace({ ...base, lessons: lessons([100, 100, 100]) })
    const after = computePace({
      ...base,
      lessons: lessons([100, 100, 100], 1),
      previousMinutesPerDay: before.minutesPerDay,
    })
    expect(after.minutesPerDay).toBeLessThan(before.minutesPerDay)
    expect(after.change).toBe(after.minutesPerDay - before.minutesPerDay)
  })
  it('handles done, no time left and past exams', () => {
    const b = { restDay: null, weeklyMinutes: 700 }
    expect(
      computePace({ ...b, lessons: lessons([10], 1), today: '2026-11-29', examDate: '2026-12-04' })
        .state,
    ).toBe('review-only')
    expect(
      computePace({ ...b, lessons: lessons([10]), today: '2026-12-04', examDate: '2026-12-04' })
        .state,
    ).toBe('no-time')
    expect(
      computePace({ ...b, lessons: lessons([10]), today: '2026-12-05', examDate: '2026-12-04' })
        .state,
    ).toBe('past')
  })
})
