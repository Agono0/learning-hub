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
