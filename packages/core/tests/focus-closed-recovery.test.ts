/** Session end while the app was closed (spec 08 file 16, AMB-1604). */
import { describe, expect, it } from 'vitest'
import {
  WRAP_UP_WINDOW_HOURS,
  durationAfterClockChange,
  endFromStored,
  openDecision,
  recoveryDefault,
  silentDeleteAllowed,
  unpersistedStart,
} from '../src/focus/end/closed-recovery'

const HOUR = 3_600_000

describe('the end time', () => {
  it('is computed from the stored start, not from when the app reopened', () => {
    expect(endFromStored(1_000_000, 1_500)).toBe(2_500_000)
  })

  it('keeps the timer duration when the device clock moved', () => {
    expect(
      durationAfterClockChange({ timerSeconds: 1500, wallSeconds: 9000, clockChanged: true }),
    ).toBe(1500)
    expect(
      durationAfterClockChange({ timerSeconds: 1500, wallSeconds: 1500, clockChanged: false }),
    ).toBe(1500)
  })
})

describe('the twelve hour window', () => {
  it('offers the wrap up inside it and the journal only after it', () => {
    expect(WRAP_UP_WINDOW_HOURS).toBe(12)
    expect(openDecision(0, 11 * HOUR)).toBe('wrap-up')
    expect(openDecision(0, 12 * HOUR)).toBe('wrap-up')
    expect(openDecision(0, 13 * HOUR)).toBe('journal-only')
  })
})

describe('a start that was never saved', () => {
  it('records nothing and says a session may have been lost', () => {
    const result = unpersistedStart()
    expect(result.recorded).toBe(false)
    expect(result.notice).toBe('A session may have been lost.')
  })

  it('keeps the session by default and never deletes one silently', () => {
    expect(recoveryDefault()).toBe('keep')
    expect(silentDeleteAllowed()).toBe(false)
  })
})
