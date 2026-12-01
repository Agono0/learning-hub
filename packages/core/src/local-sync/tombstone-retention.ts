/**
 * Tombstone retention for local sync (spec 26-local-sync LSYN-031 rule 3).
 *
 * A tombstone is how a delete survives an offline device: purge it too early and the record comes
 * back the next time that device syncs. So a tombstone is kept until every trusted peer has
 * acknowledged it, or until the retention window passes, whichever comes first - the window is
 * the escape hatch for a peer that will never come back, and the acknowledgement rule is what
 * stops a peer that has not synced yet from resurrecting the row.
 *
 * The rule is pure: the caller owns the acknowledgement ledger, this only decides.
 */

/** Proposed retention window (LSYN-031 rule 3): 90 days. */
export const TOMBSTONE_RETENTION_DAYS = 90

/** The same window in milliseconds. */
export const TOMBSTONE_RETENTION_MS = TOMBSTONE_RETENTION_DAYS * 24 * 60 * 60 * 1000

export interface TombstoneRetentionInput {
  /** When the delete happened (ms since epoch). */
  deletedAt: number
  /** Peers that have acknowledged this tombstone. */
  acknowledgedBy: Iterable<string>
  /** Peers the device currently trusts; an empty set means there is nobody to wait for. */
  trustedPeers: Iterable<string>
  now: number
}

export type TombstonePurgeReason =
  'all_peers_acknowledged' | 'retention_window_elapsed' | 'waiting_for_peers'

export interface TombstoneRetentionVerdict {
  purge: boolean
  reason: TombstonePurgeReason
  /** Trusted peers that still have not acknowledged it; empty when the verdict is a purge. */
  waitingFor: string[]
}

/**
 * Decides whether a tombstone may be purged (rule 3).
 *
 * Order matters: acknowledgement is checked first, so a fully acknowledged tombstone is purged
 * long before the window, and the window only ever covers the "peer never came back" case. A
 * device with no trusted peers has nothing to wait for and purges immediately.
 */
export function tombstoneRetention(input: TombstoneRetentionInput): TombstoneRetentionVerdict {
  const acknowledged = new Set(input.acknowledgedBy)
  const waitingFor = [...new Set(input.trustedPeers)].filter((peer) => !acknowledged.has(peer))
  if (waitingFor.length === 0) {
    return { purge: true, reason: 'all_peers_acknowledged', waitingFor: [] }
  }
  if (input.now - input.deletedAt >= TOMBSTONE_RETENTION_MS) {
    return { purge: true, reason: 'retention_window_elapsed', waitingFor: [] }
  }
  return { purge: false, reason: 'waiting_for_peers', waitingFor: waitingFor.sort() }
}

/** The purge date a tombstone is guaranteed to go by, whatever the peers do (for the UI and tests). */
export function tombstoneExpiresAt(deletedAt: number): number {
  return deletedAt + TOMBSTONE_RETENTION_MS
}
