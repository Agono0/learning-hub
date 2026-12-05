/** Wrap up for interrupted sessions (spec 08 file 16, AMB-1605). */
import { describe, expect, it } from 'vitest'
import {
  continueOffer,
  countsTowardCompletedSessions,
  countsTowardFocusMinutes,
  remainingMinutes,
  repeatNoteDue,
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
    expect(wrapUpWording(true)).toBe('c4c.end.interrupted')
    expect(wrapUpWording(false)).toBe('c4c.end.complete')
  })

  it('offers the remaining time, defaulting to no', () => {
    expect(continueOffer(10)).toEqual({ offered: true, default: 'no' })
    expect(continueOffer(0).offered).toBe(false)
  })
})

describe('tone', () => {
  it('notes repeated interruptions once, without blame', () => {
    expect(repeatedInterruptionNote(2)).toBeNull()
    expect(repeatedInterruptionNote(3)).toEqual({
      key: 'c4c.end.repeatNote',
      params: { count: 3 },
    })
  })

  it('returns keys the catalog has in both locales', async () => {
    const { en } = await import('../src/i18n/catalogs/lanes/c4c-focus-wiring')
    const { ar } = await import('../src/i18n/catalogs/lanes/c4c-focus-wiring.ar')
    const keys = [wrapUpWording(true), wrapUpWording(false), repeatedInterruptionNote(3)!.key]
    for (const key of keys) {
      expect(en[key], `en ${key}`).toBeTruthy()
      expect(ar[key], `ar ${key}`).toBeTruthy()
      expect(ar[key], `ar ${key} is Arabic`).toMatch(/[\u0600-\u06FF]/)
    }
  })

  it('never blames a streak', () => {
    expect(streakMessage()).toBeNull()
  })
})

describe('the remaining minutes', () => {
  it('is what the plan did not use, rounded up, and zero once it was met', () => {
    expect(remainingMinutes(25, 12 * 60)).toBe(13)
    expect(remainingMinutes(25, 12.5 * 60)).toBe(13)
    expect(remainingMinutes(25, 25 * 60)).toBe(0)
    expect(remainingMinutes(25, 40 * 60)).toBe(0)
    expect(continueOffer(remainingMinutes(25, 25 * 60)).offered).toBe(false)
  })
})

describe('the day note, once', () => {
  it('is due on the session that takes the day to three, and not before or after', () => {
    expect(repeatNoteDue(2, 1)).toBe(false)
    expect(repeatNoteDue(3, 1)).toBe(true)
    expect(repeatNoteDue(3, 3)).toBe(true)
    expect(repeatNoteDue(4, 1)).toBe(false)
    expect(repeatNoteDue(5, 0)).toBe(false)
  })
})
