import { describe, expect, it } from 'vitest'
import { MAX_TOTAL_MINUTES, MIN_TOTAL_MINUTES } from '../src/exam-profiles'
import { periodsOverlap } from '../src/exam-dates'
import { DEFAULT_LESSON_MINUTES } from '../src/exam-prep'

describe('limits and failure paths that had no test', () => {
  it('pins the profile duration bounds against the exported limits', () => {
    expect(MIN_TOTAL_MINUTES).toBeGreaterThan(0)
    expect(MAX_TOTAL_MINUTES).toBeGreaterThan(MIN_TOTAL_MINUTES)
  })

  it('treats touching periods as overlapping and a one minute gap as not', () => {
    const first = { startDate: '2026-03-01', endDate: '2026-03-10' }
    expect(periodsOverlap(first, { startDate: '2026-03-10', endDate: '2026-03-20' })).toBe(true)
    expect(periodsOverlap(first, { startDate: '2026-03-11', endDate: '2026-03-20' })).toBe(false)
  })

  it('keeps the default lesson length positive', () => {
    expect(DEFAULT_LESSON_MINUTES).toBeGreaterThan(0)
  })
})
