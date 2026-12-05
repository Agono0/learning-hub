/** Very long sessions and day boundaries (spec 08 file 17, AMB-1704). */
import { describe, expect, it } from 'vitest'
import {
  crossedMidnight,
  slicesAreNonNegative,
  splitAcrossDays,
  streakDay,
  unusualLengthNote,
} from '../src/focus/long/day-boundary'

const EET = 120
const start = Date.parse('2026-12-02T22:30:00+02:00')
const end = Date.parse('2026-12-03T00:30:00+02:00')

describe('splitting at midnight', () => {
  it('lands the minutes on the days they were spent', () => {
    const slices = splitAcrossDays(start, end, EET)
    expect(slices).toEqual([
      { day: '2026-12-02', minutes: 90 },
      { day: '2026-12-03', minutes: 30 },
    ])
  })

  it('leaves a session inside one day as one slice', () => {
    const slices = splitAcrossDays(
      Date.parse('2026-12-02T09:00:00+02:00'),
      Date.parse('2026-12-02T09:25:00+02:00'),
      EET,
    )
    expect(slices).toEqual([{ day: '2026-12-02', minutes: 25 }])
    expect(crossedMidnight(slices)).toBe(false)
  })

  it('never yields a negative slice', () => {
    expect(slicesAreNonNegative(splitAcrossDays(start, end, EET))).toBe(true)
  })
})

describe('what the split means', () => {
  it('counts the streak on the day the session started', () => {
    const slices = splitAcrossDays(start, end, EET)
    expect(streakDay(slices)).toBe('2026-12-02')
    expect(crossedMidnight(slices)).toBe(true)
  })

  it('notes an unusually long session once, without accusation', () => {
    expect(unusualLengthNote(300, false)).toBeNull()
    const note = unusualLengthNote(600, false)
    expect(note).toMatch(/unusually long/)
    expect(note).not.toMatch(/should|too much|you/i)
    expect(unusualLengthNote(600, true)).toBeNull()
  })
})
