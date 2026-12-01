/**
 * A time-limited form (TMF-001, spec 14.127).
 *
 * The cases that decide behaviour: the clock counts from the recorded start,
 * not from now; the deadline moves by exactly the granted extension; expiry is
 * inclusive; the timeout marker is stored, not guessed; a timed form refuses
 * save-and-resume; and the alarm starts only in the final stretch.
 */
import { describe, expect, it } from 'vitest'
import { FormError } from '../src/forms/model'
import {
  assertResumeAllowed,
  assertTimeLimitMinutes,
  attemptDeadline,
  attemptState,
  extendAttempt,
  inFinalStretch,
  startAttempt,
  startDisclosure,
  submittedBy,
  TIMED_FORM_LIMITS,
} from '../src/forms/timing'

describe('the attempt clock (TMF-001 rules 2 to 4)', () => {
  const start = '2026-12-05T09:00:00.000Z'

  it('starts at the recorded first interaction, not at page load', () => {
    const clock = startAttempt(20, start)
    expect(clock).toEqual({ minutes: 20, startedAt: start, extensionMinutes: 0 })
    expect(attemptDeadline(clock)).toBe('2026-12-05T09:20:00.000Z')
    // A later "now" never moves the deadline: the clock is server state.
    expect(attemptState(clock, '2026-12-05T09:10:00.000Z').deadline).toBe(
      '2026-12-05T09:20:00.000Z',
    )
  })

  it('reports the remaining time and expires at the deadline itself', () => {
    const clock = startAttempt(20, start)
    expect(attemptState(clock, '2026-12-05T09:00:00.000Z')).toEqual({
      open: true,
      remainingMs: 20 * 60_000,
      expired: false,
      deadline: '2026-12-05T09:20:00.000Z',
    })
    const last = attemptState(clock, '2026-12-05T09:19:59.999Z')
    expect(last.open).toBe(true)
    expect(last.expired).toBe(false)
    const at = attemptState(clock, '2026-12-05T09:20:00.000Z')
    expect(at.open).toBe(false)
    expect(at.expired).toBe(true)
    expect(at.remainingMs).toBe(0)
    // Never negative: a page left open for an hour shows zero, not -3000.
    expect(attemptState(clock, '2026-12-05T10:00:00.000Z').remainingMs).toBe(0)
  })

  it('moves the deadline by exactly the granted extension and records it', () => {
    const clock = extendAttempt(startAttempt(20, start), 10)
    expect(clock.extensionMinutes).toBe(10)
    expect(attemptDeadline(clock)).toBe('2026-12-05T09:30:00.000Z')
    expect(attemptState(clock, '2026-12-05T09:25:00.000Z').open).toBe(true)
    // Extensions stack, and the clock they were granted to is not mutated.
    const twice = extendAttempt(clock, 5)
    expect(twice.extensionMinutes).toBe(15)
    expect(clock.extensionMinutes).toBe(10)
    expect(() => extendAttempt(clock, 0)).toThrow(FormError)
  })

  it('marks an expired response as a timeout and a live one as the person', () => {
    const clock = startAttempt(5, start)
    expect(submittedBy(attemptState(clock, '2026-12-05T09:04:00.000Z'))).toBe('person')
    expect(submittedBy(attemptState(clock, '2026-12-05T09:05:00.000Z'))).toBe('timeout')
  })
})

describe('the stated window (TMF-001 rules 1, 3, 5 and 6)', () => {
  it('accepts whole minutes inside the stated bounds only', () => {
    expect(assertTimeLimitMinutes(TIMED_FORM_LIMITS.minMinutes)).toBe(1)
    expect(assertTimeLimitMinutes(TIMED_FORM_LIMITS.maxMinutes)).toBe(600)
    expect(() => assertTimeLimitMinutes(0)).toThrow(FormError)
    expect(() => assertTimeLimitMinutes(601)).toThrow(FormError)
    expect(() => assertTimeLimitMinutes(2.5)).toThrow(FormError)
    expect(() => startAttempt(0, '2026-12-05T09:00:00.000Z')).toThrow(FormError)
  })

  it('states the minutes, what happens at zero and that it cannot be paused', () => {
    expect(startDisclosure(20)).toEqual({
      minutes: 20,
      atZero: 'submit-current-answers',
      pausable: false,
    })
    expect(() => startDisclosure(0)).toThrow(FormError)
  })

  it('refuses save-and-resume on a timed form', () => {
    expect(() => assertResumeAllowed(true)).toThrow(/cannot offer save and resume/)
    expect(() => assertResumeAllowed(false)).not.toThrow()
  })

  it('warns only in the final stretch', () => {
    const clock = startAttempt(20, '2026-12-05T09:00:00.000Z')
    expect(inFinalStretch(attemptState(clock, '2026-12-05T09:10:00.000Z'))).toBe(false)
    expect(inFinalStretch(attemptState(clock, '2026-12-05T09:19:00.000Z'))).toBe(true)
    // An expired attempt is not "about to expire": it is done.
    expect(inFinalStretch(attemptState(clock, '2026-12-05T09:20:00.000Z'))).toBe(false)
    expect(inFinalStretch(attemptState(clock, '2026-12-05T09:18:00.000Z'), 3)).toBe(true)
  })
})
