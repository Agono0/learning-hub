/** Owner pairing (L5): secret strength, one-time use, expiry, global lockout, explicit adoption. */
import { describe, expect, it } from 'vitest'
import {
  PAIRING_FAILURE_WINDOW_MINUTES,
  PAIRING_LOCKOUT_MINUTES,
  PAIRING_MAX_FAILURES,
  PAIRING_TTL_MINUTES,
  decidePairing,
  freshOwnerActorId,
  hashPairingSecret,
  looksLikePairingSecret,
  newPairing,
  ownerActorFor,
  pairingLocked,
  validateAdoptedActor,
} from '../src/auth/index'

const NOW = Date.parse('2026-12-01T10:00:00.000Z')
const MIN = 60_000

describe('newPairing', () => {
  it('makes a 256-bit secret, stores only its hash, expires in ten minutes', () => {
    const { secret, record } = newPairing({
      id: 'p1',
      nowMs: NOW,
      owner: { mode: 'fresh' },
      issuedVia: 'cli',
    })
    expect(looksLikePairingSecret(secret)).toBe(true)
    expect(secret.length).toBe(4 + 43)
    expect(record.codeHash).toBe(hashPairingSecret(secret))
    expect(JSON.stringify(record)).not.toContain(secret)
    expect(Date.parse(record.expiresAt) - NOW).toBe(PAIRING_TTL_MINUTES * MIN)
    expect(record.consumedAt).toBeNull()
  })
  it('two pairings never share a secret', () => {
    const a = newPairing({ id: 'a', nowMs: NOW, owner: { mode: 'fresh' }, issuedVia: 'cli' })
    const b = newPairing({ id: 'b', nowMs: NOW, owner: { mode: 'fresh' }, issuedVia: 'cli' })
    expect(a.secret).not.toBe(b.secret)
  })
  it('adoption must name a plain actor id', () => {
    expect(() => validateAdoptedActor('  ')).toThrow()
    expect(() => validateAdoptedActor('a b')).toThrow()
    expect(() => validateAdoptedActor('x'.repeat(201))).toThrow()
    expect(validateAdoptedActor(' local ')).toBe('local')
  })
})

describe('decidePairing', () => {
  const issue = (owner: Parameters<typeof newPairing>[0]['owner'] = { mode: 'fresh' }) =>
    newPairing({ id: 'p', nowMs: NOW, owner, issuedVia: 'cli' })
  const base = { failureTimesMs: [] as number[], ownerExists: false, nowMs: NOW + MIN }

  it('accepts the right secret once', () => {
    const { secret, record } = issue()
    const r = decidePairing({ ...base, presented: secret, candidates: [record] })
    expect(r.ok).toBe(true)
  })
  it('refuses wrong, malformed, used and expired', () => {
    const { secret, record } = issue()
    const other = issue().secret
    expect(decidePairing({ ...base, presented: other, candidates: [record] })).toMatchObject({
      refusal: 'unknown',
    })
    expect(decidePairing({ ...base, presented: 'lhp_short', candidates: [record] })).toMatchObject({
      refusal: 'malformed',
    })
    expect(
      decidePairing({
        ...base,
        presented: secret,
        candidates: [{ ...record, consumedAt: new Date(NOW).toISOString() }],
      }),
    ).toMatchObject({ refusal: 'used' })
    expect(
      decidePairing({
        ...base,
        nowMs: NOW + (PAIRING_TTL_MINUTES + 1) * MIN,
        presented: secret,
        candidates: [record],
      }),
    ).toMatchObject({ refusal: 'expired' })
  })
  it('refuses everything once an owner exists, even a correct secret', () => {
    const { secret, record } = issue()
    expect(
      decidePairing({ ...base, ownerExists: true, presented: secret, candidates: [record] }),
    ).toMatchObject({ refusal: 'owner_exists' })
  })
  it('locks globally after repeated failures, even for the correct secret', () => {
    const { secret, record } = issue()
    const failures = Array.from({ length: PAIRING_MAX_FAILURES }, (_, i) => NOW + i * 1000)
    const r = decidePairing({
      ...base,
      failureTimesMs: failures,
      presented: secret,
      candidates: [record],
    })
    expect(r).toMatchObject({ ok: false, refusal: 'locked' })
    expect(r.ok === false && r.retryAfterSeconds).toBeGreaterThan(0)
  })
})

describe('pairingLocked', () => {
  it('opens again after the lockout passes', () => {
    const t = NOW
    const failures = Array.from({ length: PAIRING_MAX_FAILURES }, () => t)
    expect(pairingLocked(failures, t + MIN).locked).toBe(true)
    expect(pairingLocked(failures, t + (PAIRING_LOCKOUT_MINUTES + 1) * MIN).locked).toBe(false)
  })
  it('does not lock below the limit, and old failures age out of the window', () => {
    expect(pairingLocked([NOW], NOW).locked).toBe(false)
    const old = Array.from({ length: PAIRING_MAX_FAILURES }, () => NOW)
    expect(pairingLocked(old, NOW + (PAIRING_FAILURE_WINDOW_MINUTES + 20) * MIN).locked).toBe(false)
  })
})

describe('owner actor', () => {
  it('adopts exactly the actor the issuer named, or mints a fresh one', () => {
    const adopt = newPairing({
      id: 'a',
      nowMs: NOW,
      owner: { mode: 'adopt', actorId: 'local' },
      issuedVia: 'cli',
    })
    expect(ownerActorFor(adopt.record)).toBe('local')
    const fresh = newPairing({ id: 'f', nowMs: NOW, owner: { mode: 'fresh' }, issuedVia: 'cli' })
    expect(ownerActorFor(fresh.record)).toMatch(/^owner_/)
    expect(ownerActorFor(fresh.record)).not.toBe(ownerActorFor(fresh.record))
    expect(freshOwnerActorId()).not.toBe('local')
  })
})
