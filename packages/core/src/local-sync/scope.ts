/**
 * What a peer may receive (spec 26-local-sync LSYN-053 rules 1 to 4).
 *
 * Pairing is transport trust, not content access: two paired devices may talk, and that is all it
 * means (rule 1). Content moves only when it has been shared with that peer through the sharing
 * model, so a chunk request names the scope it wants and the responder checks it against its own
 * sharing state before sending anything. A request outside that scope is refused and logged
 * (rule 4) - the check is defense in depth behind the sharing model, not a replacement for it.
 *
 * The rules are pure: the caller passes its own sharing state, this decides.
 */

/** The scope a peer has with this device. `shares` empty means pairing alone (rule 1). */
export interface PeerScope {
  peerId: string
  /** Workspace ids shared with this peer. */
  workspaces?: Iterable<string>
  /** Individual share ids (a shared deck, page, list) granted to this peer. */
  shares?: Iterable<string>
}

/** What a chunk request asks for. */
export interface ChunkScopeRequest {
  peerId: string
  /** The workspace the request claims to be in, when it names one. */
  workspaceId?: string
  /** The share the request claims to be reading. */
  shareId?: string
}

export type ScopeVerdict =
  { allowed: true } | { allowed: false; reason: 'no_share' | 'out_of_scope'; message: string }

/** True when this peer has been given anything at all; pairing alone shares nothing (rule 1). */
export function hasAnyShare(scope: PeerScope): boolean {
  return [...(scope.workspaces ?? [])].length > 0 || [...(scope.shares ?? [])].length > 0
}

/**
 * Authorizes one chunk request against the device's own sharing state (rules 3 and 4).
 *
 * A peer with no share gets `no_share`; a request naming a workspace or share that was never
 * granted gets `out_of_scope`. Both are refusals the caller logs with the message, which names the
 * peer and the scope only, never content.
 */
export function authorizeChunkRequest(scope: PeerScope, request: ChunkScopeRequest): ScopeVerdict {
  if (scope.peerId !== request.peerId) {
    return {
      allowed: false,
      reason: 'out_of_scope',
      message: `local-sync: scope refused for peer ${request.peerId}: peer mismatch`,
    }
  }
  if (!hasAnyShare(scope)) {
    return {
      allowed: false,
      reason: 'no_share',
      message: `local-sync: scope refused for peer ${request.peerId}: nothing shared`,
    }
  }
  const workspaces = new Set(scope.workspaces ?? [])
  const shares = new Set(scope.shares ?? [])
  if (request.shareId !== undefined && !shares.has(request.shareId)) {
    return {
      allowed: false,
      reason: 'out_of_scope',
      message: `local-sync: scope refused for peer ${request.peerId}: share not granted`,
    }
  }
  if (request.workspaceId !== undefined && !workspaces.has(request.workspaceId)) {
    return {
      allowed: false,
      reason: 'out_of_scope',
      message: `local-sync: scope refused for peer ${request.peerId}: workspace not granted`,
    }
  }
  return { allowed: true }
}

/**
 * Filters a set of candidate records down to what the peer may receive (rule 1). A record with no
 * share is simply not sent, which is the normal case for a freshly paired device.
 */
export function recordsInScope<T extends { shareId?: string; workspaceId?: string }>(
  scope: PeerScope,
  records: readonly T[],
): T[] {
  const workspaces = new Set(scope.workspaces ?? [])
  const shares = new Set(scope.shares ?? [])
  return records.filter((record) => {
    if (record.shareId !== undefined) return shares.has(record.shareId)
    if (record.workspaceId !== undefined) return workspaces.has(record.workspaceId)
    return false
  })
}
