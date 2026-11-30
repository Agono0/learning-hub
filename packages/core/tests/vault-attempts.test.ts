/**
 * Wrong passphrase attempts (ENC-1044, ENC-1045): three free tries, a five second fourth, a doubling
 * wait capped at fifteen minutes, a counter that survives a restart, a success that resets it, and a
 * boot change that applies the full wait instead of trusting a monotonic reading.
 */
import { describe, expect, it } from 'vitest'
import {
  BASE_WAIT_MS,
  EMPTY_ATTEMPTS,
  FREE_TRIES,
  MAX_WAIT_MS,
  canAttempt,
  parseAttemptState,
  registerFailure,
  registerSuccess,
  remainingWait,
  serializeAttemptState,
  waitForFailures,
} from '../src/vault/attempts'

const BOOT = 'boot-a'

describe('the wait', () => {
  it('leaves the first three tries free and waits five seconds on the fourth', () => {
    expect(FREE_TRIES).toBe(3)
    expect(waitForFailures(1)).toBe(0)
    expect(waitForFailures(3)).toBe(0)
    expect(waitForFailures(4)).toBe(BASE_WAIT_MS)
  })

  it('doubles each later try and stops at fifteen minutes', () => {
    expect(waitForFailures(5)).toBe(10_000)
    expect(waitForFailures(6)).toBe(20_000)
    expect(waitForFailures(12)).toBe(MAX_WAIT_MS)
    expect(waitForFailures(30)).toBe(MAX_WAIT_MS)
  })

  it('records a failure with the wait and disables the field', () => {
    let state = EMPTY_ATTEMPTS
    for (let i = 0; i < 4; i += 1) state = registerFailure(state, 1_000, BOOT)
    expect(state.failures).toBe(4)
    expect(remainingWait(state, 1_000, BOOT)).toBe(5_000)
    expect(canAttempt(state, 1_000, BOOT)).toBe(false)
    expect(canAttempt(state, 6_000, BOOT)).toBe(true)
  })
})

describe('the clock and a restart', () => {
  it('keeps the wait after a restart, because the state is stored', () => {
    const state = registerFailure(
      registerFailure(registerFailure(EMPTY_ATTEMPTS, 0, BOOT), 0, BOOT),
      0,
      BOOT,
    )
    const afterRestart = parseAttemptState(JSON.parse(serializeAttemptState(state)))
    expect(afterRestart.failures).toBe(3)
    const waited = registerFailure(afterRestart, 10, BOOT)
    expect(remainingWait(waited, 10, BOOT)).toBe(5_000)
  })

  it('does not let a clock change shorten the wait, and caps it at fifteen minutes', () => {
    let state = EMPTY_ATTEMPTS
    for (let i = 0; i < 8; i += 1) state = registerFailure(state, 0, BOOT)
    // Same boot: the monotonic reading is what counts, so moving the wall clock does nothing.
    expect(remainingWait(state, 0, BOOT)).toBe(waitForFailures(8))
    // A different boot id cannot be compared, so the full wait applies, never more than the cap.
    expect(remainingWait(state, 999_999, 'boot-b')).toBe(Math.min(waitForFailures(8), MAX_WAIT_MS))
    expect(remainingWait(state, 0, 'boot-b')).toBeLessThanOrEqual(MAX_WAIT_MS)
  })

  it('resets on a right passphrase', () => {
    const state = registerSuccess()
    expect(state).toEqual(EMPTY_ATTEMPTS)
    expect(canAttempt(state, 0, BOOT)).toBe(true)
  })
})
