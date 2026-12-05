import { describe, expect, it } from 'vitest'
import {
  SessionAdmission,
  createMemoryPairKeyStore,
  pairProofFor,
  type AdmissionPeer,
} from '../src'

describe('pair key store and proof', () => {
  const peers: Record<
    string,
    { deviceId: string; keyRef: string | null; revokedAt: number | null }
  > = {
    p1: { deviceId: 'dev-b', keyRef: 'ref1', revokedAt: null },
    gone: { deviceId: 'dev-c', keyRef: 'ref2', revokedAt: 5 },
  }
  const lookup = { trustedPeer: (id: string) => peers[id] ?? null, localDeviceId: () => 'dev-a' }

  it('derives a proof only when the key is held, and ignores blank keys', () => {
    const store = createMemoryPairKeyStore()
    expect(pairProofFor(store, lookup, 'p1')).toBeNull()
    store.store('ref1', '   ')
    expect(store.has('ref1')).toBe(false)
    store.store('ref1', ' secret ')
    const proof = pairProofFor(store, lookup, 'p1')
    expect(proof).not.toBeNull()
    expect(pairProofFor(store, lookup, 'p1')).toEqual(proof)
    store.clear()
    expect(pairProofFor(store, lookup, 'p1')).toBeNull()
  })

  it('refuses a revoked or unknown peer', () => {
    const store = createMemoryPairKeyStore()
    store.store('ref2', 'k')
    expect(pairProofFor(store, lookup, 'gone')).toBeNull()
    expect(pairProofFor(store, lookup, 'nobody')).toBeNull()
  })
})

describe('SessionAdmission', () => {
  const rows: Record<string, AdmissionPeer> = {
    p1: { pairId: 'p1', revokedAt: null, lastSyncAt: null },
    gone: { pairId: 'gone', revokedAt: 1, lastSyncAt: null },
  }
  const make = () =>
    new SessionAdmission({
      peers: { getPeer: (id) => rows[id] ?? null, markSynced: () => undefined, label: (id) => id },
    })
  const req = (pairId: string) => ({
    pairId,
    role: 'host' as const,
    transport: 'lan',
    manual: true,
  })

  it('admits once, refuses a duplicate, a revoked peer and an unknown peer', () => {
    const a = make()
    const first = a.start(req('p1'), 1000)
    expect(first.ok && !first.queued).toBe(true)
    const dup = a.start(req('p1'), 1001)
    expect(dup.ok).toBe(false)
    if (!dup.ok) expect(dup.kind).toBe('already_active')
    const rev = a.start(req('gone'), 1002)
    if (!rev.ok) expect(rev.kind).toBe('peer_revoked')
    const none = a.start(req('x'), 1003)
    if (!none.ok) expect(none.kind).toBe('no_such_peer')
    expect(a.active()).toHaveLength(1)
  })

  it('frees the slot and calls onSessionEnded when a session is cancelled', () => {
    const ended: string[] = []
    const a = new SessionAdmission({
      peers: { getPeer: (id) => rows[id] ?? null, markSynced: () => undefined, label: (id) => id },
      onSessionEnded: (id) => ended.push(id),
    })
    const out = a.start(req('p1'), 1000)
    if (!out.ok || out.queued) throw new Error('expected a session')
    out.session.cancel()
    expect(ended).toEqual([out.session.id])
    expect(a.records()).toHaveLength(1)
    expect(a.active()).toHaveLength(0)
  })
})
