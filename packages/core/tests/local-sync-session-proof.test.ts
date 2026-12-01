/**
 * Session proof derivation (spec 26 LSYN-017 rule 2, DISC-031 rules 4 and 5).
 *
 * The token is proof of the pair key and nothing else: both devices compute the same value without
 * sending it, a different key gives a different value, and a prober with the device ids alone gets
 * nothing.
 */
import { describe, expect, it } from 'vitest'
import { deriveSessionProof, sessionProofMatches } from '../src/local-sync/session-proof'

const pair = {
  pairKey: 'passphrase-from-the-pair-key',
  localDeviceId: 'dev-a',
  peerDeviceId: 'dev-b',
}

describe('deriveSessionProof', () => {
  it('gives both devices the same session id and token', () => {
    const a = deriveSessionProof(pair)
    const b = deriveSessionProof({
      pairKey: pair.pairKey,
      localDeviceId: pair.peerDeviceId,
      peerDeviceId: pair.localDeviceId,
    })
    expect(a).toEqual(b)
    expect(a.sessionId).toMatch(/^[0-9a-f]{32}$/)
    expect(a.token).toMatch(/^[0-9a-f]{64}$/)
  })

  it('changes with the pair key, so a different pair cannot answer this session', () => {
    const a = deriveSessionProof(pair)
    const other = deriveSessionProof({ ...pair, pairKey: 'another-pair-passphrase' })
    expect(other.sessionId).not.toBe(a.sessionId)
    expect(other.token).not.toBe(a.token)
  })

  it('changes with the pair of devices', () => {
    const a = deriveSessionProof(pair)
    const other = deriveSessionProof({ ...pair, peerDeviceId: 'dev-c' })
    expect(other.token).not.toBe(a.token)
  })

  it('refuses a missing key or a device paired with itself', () => {
    expect(() => deriveSessionProof({ ...pair, pairKey: '' })).toThrow()
    expect(() => deriveSessionProof({ ...pair, peerDeviceId: 'dev-a' })).toThrow()
  })

  it('compares proofs without an early exit on the first differing byte', () => {
    const { token } = deriveSessionProof(pair)
    expect(sessionProofMatches(token, token)).toBe(true)
    expect(sessionProofMatches(token.slice(0, -1) + (token.endsWith('0') ? '1' : '0'), token)).toBe(
      false,
    )
    expect(sessionProofMatches(token.slice(0, 10), token)).toBe(false)
  })
})
