/** Interruption during a break (spec 08 file 29, AMB-2903). */
import { describe, expect, it } from 'vitest'
import {
  STALE_BREAK_MINUTES,
  breakEndedByClose,
  breakSecondsWithin,
  interruptBreak,
  workAfterStaleBreak,
} from '../src/focus/resume/break-away'

describe('a break interrupted', () => {
  it('holds the break and keeps away time apart from break time', () => {
    const result = interruptBreak({ breakSeconds: 120, awaySeconds: 45 })
    expect(result.breakHeld).toBe(true)
    expect(result.awaySeconds).toBe(45)
    expect(result.breakSeconds).toBe(120)
    expect(result.ended).toBe(false)
  })

  it('ends a stale break after ten minutes away', () => {
    expect(STALE_BREAK_MINUTES).toBe(10)
    expect(interruptBreak({ breakSeconds: 120, awaySeconds: 600 }).ended).toBe(true)
  })

  it('puts the work timer back where it was', () => {
    expect(workAfterStaleBreak(1500)).toEqual({ position: 1500, ready: true })
  })
})

describe('limits', () => {
  it('ends a break at the last recorded moment when the app closed', () => {
    expect(breakEndedByClose(95)).toBe(95)
  })

  it('never runs past the chosen break length', () => {
    expect(breakSecondsWithin(400, 5)).toBe(300)
    expect(breakSecondsWithin(200, 5)).toBe(200)
    expect(breakSecondsWithin(2000, null)).toBe(2000)
  })
})
