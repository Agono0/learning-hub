/** Break and next session offers (spec 08 file 16, AMB-1602). */
import { describe, expect, it } from 'vitest'
import {
  BREAK_CAP_MINUTES,
  afterDismissal,
  breakLengthMinutes,
  breakRecordKind,
  enterKey,
  nextSessionOffer,
  preselectedAction,
  thirdBreakWarning,
} from '../src/focus/end/break-offer'

describe('break length', () => {
  it('follows the user setting when there is one', () => {
    expect(breakLengthMinutes(5, 60)).toBe(5)
  })

  it('defaults to a fifth of the session, capped at fifteen minutes', () => {
    expect(breakLengthMinutes(null, 25)).toBe(5)
    expect(breakLengthMinutes(null, 120)).toBe(BREAK_CAP_MINUTES)
    expect(BREAK_CAP_MINUTES).toBe(15)
    expect(breakLengthMinutes(null, 2)).toBe(1)
  })

  it('is recorded as a break, never as focus', () => {
    expect(breakRecordKind()).toBe('break')
  })
})

describe('offers', () => {
  it('offers a next session only when a block is left today', () => {
    expect(nextSessionOffer(2)).toBe('offered')
    expect(nextSessionOffer(0)).toBe('absent')
  })

  it('preselects nothing and closes on Enter', () => {
    expect(preselectedAction()).toBeNull()
    expect(enterKey()).toBe('close')
  })

  it('warns once on a third break in the hour without blocking', () => {
    expect(thirdBreakWarning(1)).toBeNull()
    expect(thirdBreakWarning(2)).toEqual({ warn: true, block: false })
  })

  it('stays closed after a dismissal until the next session ends', () => {
    expect(afterDismissal()).toBe('closed-until-next-session-end')
  })
})
