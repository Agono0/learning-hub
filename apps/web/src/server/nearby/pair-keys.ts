/**
 * Web-runtime binding of the core pair-key seam. The store and the proof derivation live in
 * `@learning-hub/core` (so the desktop webview reaches them too); this file supplies the
 * database-backed reads and keeps the names the routes and tests already import.
 */
import {
  createMemoryPairKeyStore,
  pairProofFor as coreProofFor,
  type PairProofLookup,
} from '@learning-hub/core/local-sync/pair-keys'
import type { type SessionProof } from '@learning-hub/core/local-sync/session-proof'
import * as peerIdentityRepo from '@learning-hub/db/repos/peer-identity'
import * as trustedPeersRepo from '@learning-hub/db/repos/trusted-peers'

const store = createMemoryPairKeyStore()

/** Keeps the passphrase under the peer row's opaque reference. */
export function storePairKey(ref: string, key: string): void {
  store.store(ref, key)
}

export function forgetPairKey(ref: string): void {
  store.forget(ref)
}

export function hasPairKey(ref: string): boolean {
  return store.has(ref)
}

/** Test seam: empties the process store between cases. */
export function clearPairKeys(): void {
  store.clear()
}

/** This install's stable device id (DISC-008 rule 5); created once if it is missing. */
export function localDeviceId(): string {
  const existing = peerIdentityRepo.getPeerIdentity()
  if (existing) return existing.deviceId
  const deviceId = crypto.randomUUID().replace(/-/g, '')
  return peerIdentityRepo.ensurePeerIdentity({ deviceId, displayName: 'this device' }).identity
    .deviceId
}

const lookup: PairProofLookup = {
  trustedPeer: (pairId) => {
    const peer = trustedPeersRepo.getTrustedPeer(pairId)
    return peer
      ? { deviceId: peer.deviceId, keyRef: peer.keyRef ?? null, revokedAt: peer.revokedAt }
      : null
  },
  localDeviceId,
}

export function pairProofFor(pairId: string): SessionProof | null {
  return coreProofFor(store, lookup, pairId)
}
