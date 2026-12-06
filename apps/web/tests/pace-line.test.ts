import { describe, expect, it } from 'vitest'
import { computePace } from '@learning-hub/core/exam-prep/pace'
import { paceLine } from '../src/lib/pace-line'

const base = { today: '2026-11-29', examDate: '2026-12-04', restDay: null, weeklyMinutes: 700 }
const ls = (n: number, m: number | null, done = 0) =>
  Array.from({ length: n }, (_, i) => ({ estMinutes: m, completed: i < done }))

describe('paceLine (PLN-121)', () => {
  it('states on pace with the figure', () => {
    const l = paceLine(computePace({ ...base, lessons: ls(3, 100) }))
    expect(l.tone).toBe('ok')
    expect(l.text).toContain('60 min per study day for 5 days')
  })
  it('states a deficit as a number and a percentage', () => {
    const l = paceLine(computePace({ ...base, weeklyMinutes: 140, lessons: ls(3, 200) }))
    expect(l.tone).toBe('warn')
    expect(l.text).toMatch(/Behind by \d+ min per day \(\d+% over your 20 min\)/)
  })
  it('names the count of estimated lessons', () => {
    const l = paceLine(computePace({ ...base, lessons: [...ls(2, 60), ...ls(1, null)] }))
    expect(l.detail).toBe('1 lesson estimated at 60 min')
  })
  it('handles review-only and no-time', () => {
    expect(paceLine(computePace({ ...base, lessons: ls(2, 60, 2) })).text).toContain('Only review')
    expect(
      paceLine(computePace({ ...base, today: base.examDate, lessons: ls(1, 60) })).text,
    ).toContain('No study days left')
  })
})
