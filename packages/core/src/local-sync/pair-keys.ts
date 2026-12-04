/**
 * Pair keys held for a runtime (spec 26 DISC-031 rules 4 and 5, PLAT-263 rule 1).
 *
 * The pair passphrase proves a session: both devices derive the same per-session token from it,
 * so the token never travels. This file is the seam where that passphrase lives, and it is in
 * core so that every runtime that runs `LanSessionServer` reaches the same store: the web server
 * and the desktop webview. Core imports no database; the two reads it needs sit behind
 * `PairProofLookup`, which each runtime supplies.
 *
 * `createMemoryPairKeyStore` is memory-only. In the desktop webview that means a reload forgets
 * the keys and the pair has to re-derive them from a fresh exchange, exactly as a server restart
 * does on the web. Persisting them means the OS keychain behind this same `PairKeyStore`
 * interface; the session engine does not change. Nothing here is logged, exported or written to
 * a row; the peer row keeps only its opaque `keyRef`.
 */
import { deriveSessionProof, type SessionProof } from './session-proof'

export interface PairKeyStore {
  /** Keeps the passphrase under the peer row's opaque reference. Blank input is ignored. */
  store(ref: string, key: string): void
  forget(ref: string): void
  has(ref: string): boolean
  get(ref: string): string | null
  /** Test seam: empties the store between cases. */
  clear(): void
}

export function createMemoryPairKeyStore(): PairKeyStore {
  const keys = new Map<string, string>()
  return {
    store(ref, key) {
      const trimmed = key.trim()
      if (!ref || trimmed.length === 0) return
      keys.set(ref, trimmed)
    },
    forget: (ref) => void keys.delete(ref),
    has: (ref) => keys.has(ref),
    get: (ref) => keys.get(ref) ?? null,
    clear: () => keys.clear(),
  }
}

/** The two reads a proof needs, supplied by the runtime (database, or IPC to the shell). */
export interface PairProofLookup {
  trustedPeer(
    pairId: string,
  ): { deviceId: string; keyRef: string | null; revokedAt: number | null } | null
  /** This install's stable device id (DISC-008 rule 5). */
  localDeviceId(): string
}

/**
 * The session id and token for one paired device, or null when this runtime does not hold the
 * pair key (a restart or reload, or a pairing it did not confirm). Null is the honest answer: the
 * caller reports that the device has to pair again rather than inventing a proof.
 */
export function pairProofFor(
  store: PairKeyStore,
  lookup: PairProofLookup,
  pairId: string,
): SessionProof | null {
  const peer = lookup.trustedPeer(pairId)
  if (!peer || peer.revokedAt !== null || !peer.keyRef) return null
  const key = store.get(peer.keyRef)
  if (!key) return null
  return deriveSessionProof({
    pairKey: key,
    localDeviceId: lookup.localDeviceId(),
    peerDeviceId: peer.deviceId,
  })
}
