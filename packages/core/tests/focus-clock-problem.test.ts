/** Time and clock problems offline (spec 08 file 23, AMB-2305). */
import { describe, expect, it } from 'vitest'
import {
  CLOCK_SKEW_MINUTES,
  afterBackwardsJump,
  approximateCount,
  discardOnClockProblem,
  elapsedSeconds,
  rewritesRecordedTimes,
  skewFlag,
  zoneChangeRecorded,
} from '../src/focus/offline/clock-problem'

describe('elapsed time', () => {
  it('prefers the monotonic source', () => {
    expect(elapsedSeconds(120, 999)).toBe(120)
    expect(elapsedSeconds(null, 120)).toBe(120)
  })

  it('keeps the estimate through a backwards jump', () => {
    expect(afterBackwardsJump(300, 10)).toBe(300)
    expect(afterBackwardsJump(300, 320)).toBe(320)
  })
})

describe('a wrong clock', () => {
  it('flags a session as approximate past five minutes and corrects nothing', () => {
    expect(CLOCK_SKEW_MINUTES).toBe(5)
    expect(skewFlag(3)).toBeNull()
    expect(skewFlag(-7)).toEqual({ approximate: true, corrected: false })
  })

  it('never rewrites recorded times and never discards a session', () => {
    expect(rewritesRecordedTimes()).toBe(false)
    expect(discardOnClockProblem()).toBe(false)
  })

  it('counts approximate sessions instead of warning about them', () => {
    expect(
      approximateCount([{ approximate: true }, { approximate: false }, { approximate: true }]),
    ).toBe(2)
  })

  it('records a zone change with the session', () => {
    expect(zoneChangeRecorded('Africa/Cairo', 'Europe/London')).toEqual({
      from: 'Africa/Cairo',
      to: 'Europe/London',
    })
  })
})
