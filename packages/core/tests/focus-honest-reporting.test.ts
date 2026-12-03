/** Honest reporting for long sessions (spec 08 file 17, AMB-1706). */
import { describe, expect, it } from 'vitest'
import {
  COUNTING_STATEMENT,
  countedDays,
  focusedMinutes,
  interruptedContribution,
  longestSession,
  manualEditAvailable,
  totalMinutes,
  totalWithOvertime,
} from '../src/focus/long/honest-reporting'

describe('counting minutes', () => {
  it('floors each session and sums the floors', () => {
    expect(focusedMinutes(119)).toBe(1)
    expect(totalMinutes([119, 119])).toBe(2)
  })

  it('never rounds up per session', () => {
    expect(totalMinutes([59, 59, 59])).toBe(0)
  })

  it('states how minutes are counted in one line', () => {
    expect(COUNTING_STATEMENT).toMatch(/rounded down/)
  })
})

describe('days and records', () => {
  it('gives a midnight-crossing session two days in totals and one streak day', () => {
    const slices = [
      { day: '2026-12-02', minutes: 90 },
      { day: '2026-12-03', minutes: 30 },
    ]
    expect(countedDays(slices)).toEqual({ days: 2, streakDays: 1 })
  })

  it('names the date of the longest session, in actual minutes', () => {
    expect(
      longestSession([
        { day: '2026-12-01', seconds: 1500 },
        { day: '2026-12-02', seconds: 5400 },
      ]),
    ).toEqual({
      day: '2026-12-02',
      minutes: 90,
    })
    expect(longestSession([])).toBeNull()
  })
})

describe('no inflation', () => {
  it('counts overtime once', () => {
    expect(totalWithOvertime(25, 15)).toBe(40)
  })

  it('counts an interrupted session once', () => {
    expect(interruptedContribution(121)).toBe(2)
  })

  it('offers no manual edit of a record', () => {
    expect(manualEditAvailable()).toBe(false)
  })
})
