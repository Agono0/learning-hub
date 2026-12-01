/**
 * Pair keys held for this process (spec 26 DISC-031 rules 4 and 5, PLAT-263 rule 1).
 *
 * The pair passphrase is what proves a session: both devices derive the same per-session token
 * from it, so the token never travels and no route has to accept one. This module is the seam
 * where that passphrase lives. On the web runtime the platform's secret store is memory-only
 * (PLAT-263), so this is a process map: a restart forgets the keys and the pair has to re-derive
 * them from a fresh exchange. Nothing here is logged, exported or written to a row; the peer row
 * keeps only its opaque `keyRef`.
 */
import { deriveSessionProof, type SessionProof } from '@learning-hub/core'
import { peerIdentityRepo, trustedPeersRepo } from '@learning-hub/db'

const pairKeys = new Map<string, string>()

/** Keeps the passphrase under the peer row's opaque reference. */
export function storePairKey(ref: string, key: string): void {
  const trimmed = key.trim()
  if (!ref || trimmed.length === 0) return
  pairKeys.set(ref, trimmed)
}

export function forgetPairKey(ref: string): void {
  pairKeys.delete(ref)
}

export function hasPairKey(ref: string): boolean {
  return pairKeys.has(ref)
}

/** Test seam: empties the process store between cases. */
export function clearPairKeys(): void {
  pairKeys.clear()
}

/** This install's stable device id (DISC-008 rule 5); created once if it is missing. */
export function localDeviceId(): string {
  const existing = peerIdentityRepo.getPeerIdentity()
  if (existing) return existing.deviceId
  const deviceId = crypto.randomUUID().replace(/-/g, '')
  return peerIdentityRepo.ensurePeerIdentity({ deviceId, displayName: 'this device' }).identity
    .deviceId
}

/**
 * The session id and token for one paired device, or null when this process does not hold the
 * pair key (a restart, or a pairing this process did not confirm). Null is the honest answer:
 * the caller reports that the device has to pair again rather than inventing a proof.
 */
export function pairProofFor(pairId: string): SessionProof | null {
  const peer = trustedPeersRepo.getTrustedPeer(pairId)
  if (!peer || peer.revokedAt !== null || !peer.keyRef) return null
  const key = pairKeys.get(peer.keyRef)
  if (!key) return null
  return deriveSessionProof({
    pairKey: key,
    localDeviceId: localDeviceId(),
    peerDeviceId: peer.deviceId,
  })
}
