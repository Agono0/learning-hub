/**
 * Trust rules for paired devices (spec 26-local-sync DISC-034/035), as pure helpers: the local
 * alias wins over the advertised name, a revoked pair can never open a session, lookups go by
 * stable device id, and the list puts active pairs first.
 */
import { describe, expect, it } from 'vitest'
import {
  canOpenSession,
  findPeerByDevice,
  isPeerActive,
  peerLabel,
  peerStateLabel,
  sortPeersForDisplay,
  type TrustedPeerLike,
} from '../src/local-sync/trust'

function peer(patch: Partial<TrustedPeerLike> = {}): TrustedPeerLike {
  return {
    pairId: 'pair-1',
    deviceId: 'device-a',
    displayName: 'Kitchen laptop',
    alias: null,
    pairedAt: 1_800_000_000_000,
    lastSyncAt: null,
    revokedAt: null,
    ...patch,
  }
}

describe('peer trust rules', () => {
  it('prefers the local alias and falls back to the advertised name', () => {
    expect(peerLabel(peer())).toBe('Kitchen laptop')
    expect(peerLabel(peer({ alias: 'Work Mac' }))).toBe('Work Mac')
    expect(peerLabel(peer({ alias: '   ' }))).toBe('Kitchen laptop')
  })

  it('treats only unrevoked pairs as active', () => {
    expect(isPeerActive(peer())).toBe(true)
    expect(isPeerActive(peer({ revokedAt: 1_800_000_100_000 }))).toBe(false)
  })

  it('never opens a session with a missing or revoked pair', () => {
    expect(canOpenSession(peer())).toBe(true)
    expect(canOpenSession(peer({ revokedAt: 1 }))).toBe(false)
    expect(canOpenSession(null)).toBe(false)
    expect(canOpenSession(undefined)).toBe(false)
  })

  it('finds a renamed peer by its stable device id', () => {
    const peers = [peer({ deviceId: 'device-a' }), peer({ pairId: 'pair-2', deviceId: 'device-b' })]
    expect(findPeerByDevice(peers, 'device-b')?.pairId).toBe('pair-2')
    expect(findPeerByDevice(peers, 'device-c')).toBeNull()
  })

  it('lists active pairs before revoked ones, each by label', () => {
    const peers = [
      peer({ pairId: 'p1', deviceId: 'd1', displayName: 'Zeta', revokedAt: null }),
      peer({ pairId: 'p2', deviceId: 'd2', displayName: 'Alpha', revokedAt: 1 }),
      peer({
        pairId: 'p3',
        deviceId: 'd3',
        displayName: 'Beta',
        alias: 'Aardvark',
        revokedAt: null,
      }),
    ]
    expect(sortPeersForDisplay(peers).map((p) => p.pairId)).toEqual(['p3', 'p1', 'p2'])
  })

  it('describes a row by sync state, never by content', () => {
    const format = (at: number) => `at ${at}`
    expect(peerStateLabel(peer(), format)).toEqual({ key: 'neverSynced', value: '' })
    expect(peerStateLabel(peer({ lastSyncAt: 42 }), format)).toEqual({
      key: 'lastSync',
      value: 'at 42',
    })
    expect(peerStateLabel(peer({ revokedAt: 7 }), format)).toEqual({ key: 'revoked', value: '' })
  })
})
