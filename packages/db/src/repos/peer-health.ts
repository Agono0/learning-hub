/**
 * How each paired device is doing (spec 26 LSYN-037, DISC-034).
 *
 * The peers screen already shows when a device last synced. What it could not answer is whether the
 * pair is actually healthy: a device that fails every exchange still shows a `last_sync_at` from
 * months ago, and a device whose last three attempts failed looks the same as one that has simply
 * been idle. This module answers the three questions worth asking, from records this device owns:
 *
 * - When did it last succeed?
 * - How many attempts in a row have failed since then?
 * - Has it been quiet long enough to be worth mentioning?
 *
 * Nothing here calls the network or touches a peer. It is a read over local session records, so it
 * cannot make a peer look worse than this device's own experience of it.
 */
import { and, desc, eq, isNull } from 'drizzle-orm'
import { getDb, type LearningHubDB } from '../client'
import { syncSessions, trustedPeers } from '../schema'

type Opts = { db?: LearningHubDB }

const DAY = 24 * 60 * 60 * 1000

/** A pair is "stale" after this long without a successful exchange. */
export const PEER_STALE_AFTER_MS = 14 * DAY

export interface PeerHealth {
  pairId: string
  deviceId: string
  displayName: string
  /** The newest exchange that finished `done`, or null when none ever did. */
  lastSuccessAt: number | null
  /** The newest exchange of any outcome. */
  lastAttemptAt: number | null
  /** Failed attempts since the last success, counting back from the newest. */
  consecutiveFailures: number
  /** The last failure's code, when the newest exchange failed. */
  lastErrorCode: string | null
  /** True when the pair has been quiet longer than `staleAfterMs`. */
  stale: boolean
  /** What to do about it, in a form a screen can show without inventing words. */
  attention: 'none' | 'failing' | 'stale' | 'never'
}

export interface PeerHealthOptions extends Opts {
  now?: number
  staleAfterMs?: number
  /** Revoked pairs are excluded by default; they are not expected to sync. */
  includeRevoked?: boolean
}

/**
 * Health for every pair, worst first: a pair that is failing needs a person more than one that has
 * merely been idle, and one that has never synced needs them most of all.
 */
export function peerHealthReport(options: PeerHealthOptions = {}): PeerHealth[] {
  const db = options.db ?? getDb()
  const now = options.now ?? Date.now()
  const staleAfter = options.staleAfterMs ?? PEER_STALE_AFTER_MS

  const peers = options.includeRevoked
    ? db.select().from(trustedPeers).all()
    : db.select().from(trustedPeers).where(isNull(trustedPeers.revokedAt)).all()

  const rows: PeerHealth[] = peers.map((peer) => {
    const sessions = db
      .select()
      .from(syncSessions)
      .where(and(eq(syncSessions.peerId, peer.pairId), eq(syncSessions.state, 'done')))
      .orderBy(desc(syncSessions.endedAt))
      .limit(1)
      .all()
    const lastSuccessAt = sessions[0]?.endedAt ?? null

    const recent = db
      .select()
      .from(syncSessions)
      .where(eq(syncSessions.peerId, peer.pairId))
      .orderBy(desc(syncSessions.endedAt))
      .limit(20)
      .all()
    let consecutiveFailures = 0
    for (const row of recent) {
      if (row.state === 'failed') consecutiveFailures += 1
      else break
    }
    const lastAttemptAt = recent[0]?.endedAt ?? peer.lastSyncAt ?? null
    const lastErrorCode = recent[0]?.state === 'failed' ? (recent[0].lastErrorCode ?? null) : null

    const quietSince = lastSuccessAt ?? peer.pairedAt
    const stale = now - quietSince > staleAfter
    const attention: PeerHealth['attention'] =
      consecutiveFailures > 0
        ? 'failing'
        : lastSuccessAt === null
          ? 'never'
          : stale
            ? 'stale'
            : 'none'

    return {
      pairId: peer.pairId,
      deviceId: peer.deviceId,
      displayName: peer.displayName,
      lastSuccessAt,
      lastAttemptAt,
      consecutiveFailures,
      lastErrorCode,
      stale,
      attention,
    }
  })

  const rank: Record<PeerHealth['attention'], number> = { failing: 0, never: 1, stale: 2, none: 3 }
  return rows.sort(
    (a, b) => rank[a.attention] - rank[b.attention] || a.pairId.localeCompare(b.pairId),
  )
}

/** Just the pairs that need a person, for a summary line. */
export function peersNeedingAttention(options: PeerHealthOptions = {}): PeerHealth[] {
  return peerHealthReport(options).filter((peer) => peer.attention !== 'none')
}
