/** Wrap up for interrupted sessions (spec 08 file 16, AMB-1605). */
import { describe, expect, it } from 'vitest'
import {
  continueOffer,
  countsTowardCompletedSessions,
  countsTowardFocusMinutes,
  repeatedInterruptionNote,
  streakMessage,
  wrapUpWording,
} from '../src/focus/end/interrupted-end'

describe('what is recorded', () => {
  // The checkpoint cadence and the sub-minute floor live in `interruption` and
  // `session-record` and are tested there; this file no longer restates them.
  it('counts toward focus minutes but not toward completed sessions', () => {
    expect(countsTowardFocusMinutes()).toBe(true)
    expect(countsTowardCompletedSessions()).toBe(false)
  })
})

describe('the wrap up', () => {
  it('says the session was interrupted rather than completed', () => {
    expect(wrapUpWording(true)).toBe('This session was interrupted.')
    expect(wrapUpWording(false)).toBe('Session complete.')
  })

  it('offers the remaining time, defaulting to no', () => {
    expect(continueOffer(10)).toEqual({ offered: true, default: 'no' })
    expect(continueOffer(0).offered).toBe(false)
  })
})

describe('tone', () => {
  it('notes repeated interruptions once, without blame', () => {
    expect(repeatedInterruptionNote(2)).toBeNull()
    const note = repeatedInterruptionNote(3)
    expect(note).toMatch(/power settings/i)
    expect(note).not.toMatch(/you should|failed|your fault/i)
  })

  it('never blames a streak', () => {
    expect(streakMessage()).toBeNull()
  })
})
