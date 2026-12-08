/** Session end while the app was closed (spec 08 file 16, AMB-1604 rules 1 to 3). */
import { describe, expect, it } from 'vitest'
import { endFromStored, openDecision } from '../src/focus/end/closed-recovery'

const HOUR = 3_600_000

describe('the end time (rule 1)', () => {
  it('is computed from the stored start, not from when the app reopened', () => {
    expect(endFromStored(1_000_000, 1_500)).toBe(2_500_000)
  })

  it('adds the timer duration in seconds, whatever the wall clock did', () => {
    expect(endFromStored(0, 45 * 60)).toBe(45 * 60 * 1000)
  })
})

describe('the window after that end (rules 2 and 3)', () => {
  it('offers the wrap up inside twelve hours, the journal only after', () => {
    expect(openDecision(0, 11 * HOUR)).toBe('wrap-up')
    expect(openDecision(0, 12 * HOUR)).toBe('wrap-up')
    expect(openDecision(0, 12 * HOUR + 1)).toBe('journal-only')
    expect(openDecision(0, 13 * HOUR)).toBe('journal-only')
  })

  it('measures the window from the end, not from the reopen', () => {
    const ended = 5 * HOUR
    expect(openDecision(ended, ended + HOUR)).toBe('wrap-up')
    expect(openDecision(ended, ended + 12 * HOUR + 1)).toBe('journal-only')
  })
})
