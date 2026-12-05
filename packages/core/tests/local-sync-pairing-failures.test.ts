/**
 * Pairing failure states (spec 26 DISC-036).
 *
 * Every way pairing can fail has a named state, a plain-language reason and a next action. The
 * codes stay English for support; the copy is keyed off the code, never off message text. Three
 * failures in a row offer the help article instead of another bare retry, and five wrong code
 * entries lock code entry for five minutes without touching the hosting device.
 *
 * Nothing here carries detail that helps an attacker: `mismatch` says the code was wrong and never
 * which characters matched, and a crypto failure is generic with no retry hint.
 */
import { describe, expect, it } from 'vitest'
import {
  ENTRY_LOCKOUT_MS,
  FAILURES_BEFORE_HELP,
  FailureStreak,
  PAIRING_FAILURE_CODES,
  entryLockRemaining,
  entryLockout,
  guidanceFor,
  isRetryable,
} from '../src/local-sync/pairing-failures'

describe('the failure catalogue', () => {
  it('names every failure DISC-036 lists', () => {
    expect([...PAIRING_FAILURE_CODES]).toEqual([
      'expired',
      'locked',
      'mismatch',
      'peer_left',
      'unsupported_version',
      'permission_denied',
      'cancelled',
      'crypto_failure',
    ])
  })

  it('gives every code copy of its own', () => {
    const keys = PAIRING_FAILURE_CODES.map((code) => guidanceFor(code).copyKey)
    expect(new Set(keys).size).toBe(keys.length)
  })

  it('reads a wrong code and a vanished peer differently', () => {
    const mismatch = guidanceFor('mismatch')
    const peerLeft = guidanceFor('peer_left')
    expect(mismatch.copyKey).not.toBe(peerLeft.copyKey)
    expect(peerLeft.copyKey).toMatch(/peerLeft/)
    expect(mismatch.copyKey).toMatch(/mismatch/)
  })

  it('offers the typed code when the camera was refused', () => {
    expect(guidanceFor('permission_denied').fallback).toBe('code')
  })

  it('offers a new code once the shown one expired, and keeps the same code after a mismatch', () => {
    expect(guidanceFor('expired').retry).toBe('new_code')
    expect(guidanceFor('mismatch').retry).toBe('same_code')
    expect(guidanceFor('peer_left').retry).toBe('same_code')
  })

  it('offers no retry and no hint where a hint would help an attacker', () => {
    const crypto = guidanceFor('crypto_failure')
    expect(crypto.retry).toBe('none')
    expect(crypto.offerRetryHint).toBe(false)
    expect(crypto.copyKey).toMatch(/generic/)
    expect(guidanceFor('unsupported_version').retry).toBe('none')
    expect(isRetryable('crypto_failure')).toBe(false)
    expect(isRetryable('mismatch')).toBe(true)
  })
})

describe('repeated failures', () => {
  it('offers help instead of another bare retry on the third failure in a row', () => {
    const streak = new FailureStreak()
    expect(streak.record().showHelp).toBe(false)
    expect(streak.record().showHelp).toBe(false)
    expect(streak.record()).toEqual({ count: FAILURES_BEFORE_HELP, showHelp: true })
  })

  it('resets after a success', () => {
    const streak = new FailureStreak()
    streak.record()
    streak.record()
    streak.reset()
    expect(streak.record()).toEqual({ count: 1, showHelp: false })
  })
})

describe('entry lockout', () => {
  it('locks code entry on the fifth wrong attempt', () => {
    expect(entryLockout(4, 1_000)).toEqual({ locked: false, until: null })
    expect(entryLockout(5, 1_000)).toEqual({ locked: true, until: 1_000 + ENTRY_LOCKOUT_MS })
  })

  it('reports how long is left and nothing once the window passed', () => {
    const lockedAt = 1_000
    expect(entryLockRemaining(5, lockedAt, lockedAt + 60_000)).toBe(ENTRY_LOCKOUT_MS - 60_000)
    expect(entryLockRemaining(5, lockedAt, lockedAt + ENTRY_LOCKOUT_MS)).toBe(0)
    expect(entryLockRemaining(2, lockedAt, lockedAt + 1)).toBe(0)
  })
})
