/**
 * Pairing code state machine (spec 26-local-sync DISC-031/032): the code alphabet and display
 * form, the 120 second window, the five-attempt lockout, single use, and the pair secret that
 * appears only on a successful confirm.
 */
import { describe, expect, it } from 'vitest'
import {
  PAIRING_CODE_ALPHABET,
  PAIRING_CODE_LENGTH,
  PAIRING_CODE_TTL_MS,
  PAIRING_MAX_ATTEMPTS,
  PairingSession,
  formatPairingCode,
  generatePairingCode,
  normalizePairingCode,
} from '../src/local-sync/pairing'

const T0 = 1_800_000_000_000

function fixedBytes(values: number[]) {
  return () => {
    const out = new Uint8Array(values.length)
    for (let j = 0; j < values.length; j += 1) out[j] = values[j]!
    return out
  }
}

function sessionAt(now = T0, code = 'ABCD2345') {
  return PairingSession.start({ now, code })
}

describe('pairing codes', () => {
  it('uses an unambiguous 32-symbol alphabet and 8 characters', () => {
    expect(PAIRING_CODE_ALPHABET).toHaveLength(32)
    expect(PAIRING_CODE_ALPHABET).not.toMatch(/[01IO]/)
    expect(PAIRING_CODE_LENGTH).toBe(8)
    const code = generatePairingCode()
    expect(code).toHaveLength(8)
    for (const char of code) expect(PAIRING_CODE_ALPHABET).toContain(char)
  })

  it('maps random bytes onto the alphabet deterministically', () => {
    const code = generatePairingCode(fixedBytes([0, 1, 2, 3, 4, 5, 6, 7]))
    expect(code).toBe('23456789')
  })

  it('shows as XXXX-XXXX and normalizes typed input', () => {
    expect(formatPairingCode('ABCD2345')).toBe('ABCD-2345')
    expect(normalizePairingCode('abcd-2345')).toBe('ABCD2345')
    expect(normalizePairingCode(' ABCD 2345 ')).toBe('ABCD2345')
    expect(normalizePairingCode('ABCD-234')).toBeNull()
    expect(normalizePairingCode('ABCD-2340')).toBeNull()
    expect(normalizePairingCode('')).toBeNull()
  })
})

describe('pairing session', () => {
  it('opens awaiting confirmation with a two minute window and five tries', () => {
    const session = sessionAt()
    const snapshot = session.snapshot(T0)
    expect(snapshot.status).toBe('awaiting_confirm')
    expect(snapshot.code).toBe('ABCD-2345')
    expect(snapshot.expiresAt).toBe(T0 + PAIRING_CODE_TTL_MS)
    expect(snapshot.attemptsRemaining).toBe(PAIRING_MAX_ATTEMPTS)
    expect(snapshot.failure).toBeNull()
    expect(session.isOpen).toBe(true)
  })

  it('confirms the right code once and keeps the secret until it is taken', () => {
    const session = sessionAt()
    expect(session.takePairSecret()).toBeNull()
    const outcome = session.confirm('abcd-2345', T0 + 1000)
    expect(outcome.type).toBe('confirmed')
    if (outcome.type !== 'confirmed') throw new Error('unreachable')
    expect(outcome.pairSecret).toMatch(/^[A-Za-z0-9_-]{20,}$/)
    expect(session.takePairSecret()).toBe(outcome.pairSecret)
    expect(session.takePairSecret()).toBeNull()
    expect(session.isOpen).toBe(false)
  })

  it('refuses a second confirmation of a spent code', () => {
    const session = sessionAt()
    expect(session.confirm('ABCD2345', T0 + 1000).type).toBe('confirmed')
    expect(session.confirm('ABCD2345', T0 + 2000)).toEqual({ type: 'failed', reason: 'expired' })
  })

  it('answers whether it holds a given code, and spends no attempt saying so', () => {
    const session = sessionAt()
    expect(session.matches('ABCD-2345')).toBe(true)
    expect(session.matches('abcd2345')).toBe(true)
    expect(session.matches('ABCD2346')).toBe(false)
    expect(session.matches('nonsense')).toBe(false)
    // Asking is not an attempt: the budget is untouched, so the right code still confirms at once
    // and the session is closed to a second entry afterwards.
    expect(session.snapshot(T0).attemptsRemaining).toBe(PAIRING_MAX_ATTEMPTS)
    expect(session.confirm('ABCD2345', T0)).toEqual({
      type: 'confirmed',
      pairSecret: expect.any(String),
    })
    expect(session.matches('ABCD2345')).toBe(false)
  })

  it('keeps the session open on a wrong entry while tries remain', () => {
    const session = sessionAt()
    for (let attempt = 1; attempt < PAIRING_MAX_ATTEMPTS; attempt += 1) {
      expect(session.confirm('ZZZZ9999', T0 + attempt * 1000)).toEqual({
        type: 'failed',
        reason: 'mismatch',
      })
      expect(session.snapshot(T0 + attempt * 1000).attemptsRemaining).toBe(
        PAIRING_MAX_ATTEMPTS - attempt,
      )
      expect(session.isOpen).toBe(true)
    }
  })

  it('locks after five wrong entries and never compares again', () => {
    const session = sessionAt()
    for (let attempt = 1; attempt < PAIRING_MAX_ATTEMPTS; attempt += 1) {
      session.confirm('ZZZZ9999', T0 + attempt * 1000)
    }
    expect(session.confirm('ZZZZ9999', T0 + 5000)).toEqual({ type: 'failed', reason: 'locked' })
    expect(session.snapshot(T0 + 5000).attemptsRemaining).toBe(0)
    // Even the right code is refused once the session is locked.
    expect(session.confirm('ABCD2345', T0 + 6000)).toEqual({ type: 'failed', reason: 'locked' })
  })

  it('counts a malformed entry as a wrong one', () => {
    const session = sessionAt()
    expect(session.confirm('nope', T0 + 1000)).toEqual({ type: 'failed', reason: 'mismatch' })
    expect(session.snapshot(T0 + 1000).attemptsRemaining).toBe(PAIRING_MAX_ATTEMPTS - 1)
  })

  it('expires at 120 seconds and hides the code afterwards', () => {
    const session = sessionAt()
    expect(session.confirm('ABCD2345', T0 + PAIRING_CODE_TTL_MS)).toEqual({
      type: 'failed',
      reason: 'expired',
    })
    const snapshot = session.snapshot(T0 + PAIRING_CODE_TTL_MS + 1)
    expect(snapshot.status).toBe('failed')
    expect(snapshot.code).toBeNull()
    expect(snapshot.failure).toBe('expired')
  })

  it('reports expiry from the snapshot before anyone confirms', () => {
    const session = sessionAt()
    expect(session.snapshot(T0 + PAIRING_CODE_TTL_MS - 1).code).toBe('ABCD-2345')
    expect(session.snapshot(T0 + PAIRING_CODE_TTL_MS).failure).toBe('expired')
  })

  it('dies when the host cancels', () => {
    const session = sessionAt()
    session.cancel()
    expect(session.snapshot(T0).status).toBe('failed')
    expect(session.confirm('ABCD2345', T0 + 1000)).toEqual({ type: 'failed', reason: 'expired' })
  })

  it('gives every session its own id', () => {
    const a = sessionAt()
    const b = sessionAt()
    expect(a.sessionId).not.toBe(b.sessionId)
  })
})
