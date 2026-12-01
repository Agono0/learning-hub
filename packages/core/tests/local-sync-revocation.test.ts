/**
 * Revocation and its blast radius (spec 26 DISC-035).
 *
 * Revocation is local and immediate: once `revokedAt` is set no session can start, on either side.
 * The next time the other device makes contact it learns the pair is gone through the `pair_revoked`
 * handshake result, and its own copy of the pair goes inert too. Nothing that was already synced is
 * deleted: revocation stops future sync and touches no content. A device that is lost cannot send
 * its revocation, so the surviving side revokes locally and the stale record dies with the device.
 */
import { describe, expect, it } from 'vitest'
import {
  applyRemoteRevocation,
  canOpenSession,
  sessionRefusal,
  type TrustedPeerLike,
} from '../src/local-sync/trust'
import { WIRE_ERROR_CODES, encodeErrorFrame, parseErrorFrame } from '../src/local-sync/protocol'

function peer(overrides: Partial<TrustedPeerLike> = {}): TrustedPeerLike {
  return {
    pairId: 'pair-1',
    deviceId: 'device-1',
    displayName: 'Kitchen tablet',
    alias: null,
    pairedAt: 1_000,
    lastSyncAt: 2_000,
    revokedAt: null,
    ...overrides,
  }
}

describe('session refusal', () => {
  it('allows an active pair', () => {
    expect(sessionRefusal(peer())).toEqual({ ok: true })
  })

  it('refuses a revoked pair with the handshake code the peer understands', () => {
    expect(sessionRefusal(peer({ revokedAt: 3_000 }))).toEqual({
      ok: false,
      code: 'pair_revoked',
    })
  })

  it('refuses when there is no pair at all', () => {
    expect(sessionRefusal(null)).toEqual({ ok: false, code: 'no_pair' })
  })

  it('keeps the existing canOpenSession answer in step with the refusal', () => {
    for (const candidate of [peer(), peer({ revokedAt: 3_000 }), null]) {
      expect(canOpenSession(candidate)).toBe(sessionRefusal(candidate).ok)
    }
  })
})

describe('a revocation learned from the other side', () => {
  it('makes the local copy inert', () => {
    const revoked = applyRemoteRevocation(peer(), 5_000)
    expect(revoked.revokedAt).toBe(5_000)
    expect(sessionRefusal(revoked)).toEqual({ ok: false, code: 'pair_revoked' })
  })

  it('is idempotent and keeps the first timestamp', () => {
    const first = applyRemoteRevocation(peer({ revokedAt: 4_000 }), 5_000)
    expect(first.revokedAt).toBe(4_000)
  })

  it('leaves the pair listed, so the user can see what was revoked', () => {
    const revoked = applyRemoteRevocation(peer(), 5_000)
    expect(revoked.pairId).toBe('pair-1')
    expect(revoked.deviceId).toBe('device-1')
    expect(revoked.lastSyncAt).toBe(2_000)
  })
})

describe('pair_revoked on the wire', () => {
  it('is a member of the closed wire code set', () => {
    expect([...WIRE_ERROR_CODES]).toContain('pair_revoked')
  })

  it('round-trips as an error frame without any payload beyond the session id', () => {
    const frame = encodeErrorFrame('session-9', 'pair_revoked')
    expect(JSON.parse(frame)).toEqual({
      type: 'error',
      sessionId: 'session-9',
      code: 'pair_revoked',
    })
    expect(parseErrorFrame(frame)).toEqual({ sessionId: 'session-9', code: 'pair_revoked' })
  })
})
