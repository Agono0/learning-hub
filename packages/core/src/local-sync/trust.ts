/**
 * Trust rules for paired devices (spec 26-local-sync DISC-034/035), as pure helpers over a
 * peer record. Persistence lives in the trusted-peers repo; these decide what the UI shows and
 * whether a session may open.
 *
 * - The alias is local-only and wins over the peer's advertised name in every local surface
 *   (DISC-034 rule 4).
 * - A renamed peer keeps its device id, so identity never depends on the display name
 *   (rule 2).
 * - A revoked peer is inert: it may still be listed for its "revoked" state, but it can never
 *   open a session, and revocation leaves synced content alone (DISC-035 rules 1, 3, 5).
 */

/** The fields trust decisions read, shared by the db row and the API shape. */
export interface TrustedPeerLike {
  pairId: string
  deviceId: string
  displayName: string
  alias: string | null
  pairedAt: number
  lastSyncAt: number | null
  revokedAt: number | null
}

/** What to call a peer locally: the alias when set, otherwise the advertised name. */
export function peerLabel(peer: Pick<TrustedPeerLike, 'alias' | 'displayName'>): string {
  const alias = peer.alias?.trim()
  return alias && alias.length > 0 ? alias : peer.displayName
}

/** A peer can sync only while the pair is not revoked (DISC-034 rule 5). */
export function isPeerActive(peer: Pick<TrustedPeerLike, 'revokedAt'>): boolean {
  return peer.revokedAt === null
}

/** True when a session may open with this device (active pair only). */
export function canOpenSession(
  peer: Pick<TrustedPeerLike, 'revokedAt'> | null | undefined,
): boolean {
  return peer != null && isPeerActive(peer)
}

/**
 * Why a session may not open, in the terms the handshake carries (DISC-035). `pair_revoked` tells
 * the peer that this side revoked the pair, so its own copy goes inert on that same contact; a
 * device that was never paired gets `no_pair` instead.
 */
export type SessionRefusal = { ok: true } | { ok: false; code: 'pair_revoked' | 'no_pair' }

/** The single answer both the session gate and the handshake use, so they cannot disagree. */
export function sessionRefusal(
  peer: Pick<TrustedPeerLike, 'revokedAt'> | null | undefined,
): SessionRefusal {
  if (peer == null) return { ok: false, code: 'no_pair' }
  return isPeerActive(peer) ? { ok: true } : { ok: false, code: 'pair_revoked' }
}

/**
 * Applies a revocation learned from the other device on contact (DISC-035 rule 2). The record stays
 * listed so the user can see what was revoked and when; only the key reference and future sessions
 * are gone. Idempotent: an already revoked pair keeps its first timestamp.
 */
export function applyRemoteRevocation<T extends TrustedPeerLike>(peer: T, at: number): T {
  if (peer.revokedAt !== null) return peer
  return { ...peer, revokedAt: at }
}

/** Finds a peer by its stable device id, so a rename never breaks the lookup. */
export function findPeerByDevice<T extends Pick<TrustedPeerLike, 'deviceId'>>(
  peers: readonly T[],
  deviceId: string,
): T | null {
  return peers.find((peer) => peer.deviceId === deviceId) ?? null
}

/**
 * Display order for the trusted devices list: active pairs first, then revoked ones, each by
 * label, so a revoked device never pushes a live one down the list.
 */
export function sortPeersForDisplay<T extends TrustedPeerLike>(peers: readonly T[]): T[] {
  return [...peers].sort((a, b) => {
    const activeDelta = Number(isPeerActive(b)) - Number(isPeerActive(a))
    if (activeDelta !== 0) return activeDelta
    return peerLabel(a).localeCompare(peerLabel(b))
  })
}

/** One-line state for the list row: the last sync time, or that the pair is revoked. */
export function peerStateLabel(
  peer: Pick<TrustedPeerLike, 'lastSyncAt' | 'revokedAt'>,
  formatTime: (at: number) => string,
): { key: 'revoked' | 'neverSynced' | 'lastSync'; value: string } {
  if (!isPeerActive(peer)) return { key: 'revoked', value: '' }
  if (peer.lastSyncAt === null) return { key: 'neverSynced', value: '' }
  return { key: 'lastSync', value: formatTime(peer.lastSyncAt) }
}
