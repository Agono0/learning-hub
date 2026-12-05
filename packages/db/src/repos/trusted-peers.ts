/**
 * The trusted-peers store (migration 219; spec 26-local-sync DISC-031/034/035).
 *
 * One row per device pair, matched by the peer's stable device id so a renamed peer still
 * resolves (DISC-034 rule 2). The alias is local-only and never leaves the device (rule 4). A
 * revoked row is inert: revocation drops the key reference and blocks later sessions, but
 * never touches synced content (DISC-035 rules 1 and 3). Re-pairing the same device replaces
 * the key reference and records a fresh paired_at (DISC-031 rule 2).
 *
 * Rows are device-local: they never sync and never join backups (the shared skip/strip lists
 * are extended by the integrator).
 */
import { asc, eq } from 'drizzle-orm'
import { normalizeSyncMode, type SyncMode } from '@learning-hub/core/local-sync/settings'
import { getDb, type LearningHubDB } from '../client'
import { trustedPeers, type TrustedPeerRow } from '../schema'

/** Every trusted peer, active and revoked, ordered by display name (TrustStore.list). */
export function listTrustedPeers(opts: { db?: LearningHubDB } = {}): TrustedPeerRow[] {
  const db = opts.db ?? getDb()
  return db.select().from(trustedPeers).orderBy(asc(trustedPeers.displayName)).all()
}

export function getTrustedPeer(
  pairId: string,
  opts: { db?: LearningHubDB } = {},
): TrustedPeerRow | null {
  const db = opts.db ?? getDb()
  const [row] = db.select().from(trustedPeers).where(eq(trustedPeers.pairId, pairId)).limit(1).all()
  return row ?? null
}

export function getTrustedPeerByDevice(
  deviceId: string,
  opts: { db?: LearningHubDB } = {},
): TrustedPeerRow | null {
  const db = opts.db ?? getDb()
  const [row] = db
    .select()
    .from(trustedPeers)
    .where(eq(trustedPeers.deviceId, deviceId))
    .limit(1)
    .all()
  return row ?? null
}

/**
 * Records a confirmed pair. Re-pairing the same device replaces the key reference and the
 * paired_at and clears any revocation (DISC-031 rule 2); the local alias survives.
 */
export function recordPairing(
  input: {
    pairId: string
    deviceId: string
    displayName: string
    /** Opaque reference into platform key storage; never key material. */
    keyRef: string
    pairedAt: number
  },
  opts: { db?: LearningHubDB } = {},
): TrustedPeerRow {
  const db = opts.db ?? getDb()
  const existing = getTrustedPeerByDevice(input.deviceId, { db })
  if (existing) {
    const [updated] = db
      .update(trustedPeers)
      .set({
        pairId: input.pairId,
        displayName: input.displayName,
        keyRef: input.keyRef,
        pairedAt: input.pairedAt,
        revokedAt: null,
      })
      .where(eq(trustedPeers.deviceId, input.deviceId))
      .returning()
      .all()
    return updated!
  }
  const [created] = db
    .insert(trustedPeers)
    .values({
      pairId: input.pairId,
      deviceId: input.deviceId,
      displayName: input.displayName,
      keyRef: input.keyRef,
      pairedAt: input.pairedAt,
    })
    .returning()
    .all()
  return created!
}

/** Sets or clears the local-only alias (TrustStore.rename; DISC-034 rule 4). */
export function renameTrustedPeer(
  pairId: string,
  alias: string | null,
  opts: { db?: LearningHubDB } = {},
): TrustedPeerRow | null {
  const db = opts.db ?? getDb()
  const trimmed = alias?.trim() ?? ''
  const [updated] = db
    .update(trustedPeers)
    .set({ alias: trimmed.length === 0 ? null : trimmed.slice(0, 80) })
    .where(eq(trustedPeers.pairId, pairId))
    .returning()
    .all()
  return updated ?? null
}

/**
 * Revokes a pair (TrustStore.revoke): local and immediate, the key reference is dropped, and
 * no synced content is touched (DISC-035 rules 1 and 3).
 */
export function revokeTrustedPeer(
  pairId: string,
  opts: { at?: number; db?: LearningHubDB } = {},
): TrustedPeerRow | null {
  const db = opts.db ?? getDb()
  const [updated] = db
    .update(trustedPeers)
    .set({ revokedAt: opts.at ?? Date.now(), keyRef: null })
    .where(eq(trustedPeers.pairId, pairId))
    .returning()
    .all()
  return updated ?? null
}

/**
 * Sets how a peer syncs (LSYN-026): manual, on meeting, or scheduled. The value
 * is normalized on the way in and on the way out, so an unknown mode can only
 * ever mean manual - a corrupt row must not start a session on its own.
 */
export function setTrustedPeerSyncMode(
  pairId: string,
  mode: unknown,
  opts: { db?: LearningHubDB } = {},
): TrustedPeerRow | null {
  const db = opts.db ?? getDb()
  const [updated] = db
    .update(trustedPeers)
    .set({ syncMode: normalizeSyncMode(mode) })
    .where(eq(trustedPeers.pairId, pairId))
    .returning()
    .all()
  return updated ?? null
}

/** The stored sync mode of a peer row, resolved to a mode we act on (LSYN-026 rule 2). */
export function trustedPeerSyncMode(row: Pick<TrustedPeerRow, 'syncMode'>): SyncMode {
  return normalizeSyncMode(row.syncMode)
}

/** Stamps the last successful sync with a peer. */
export function markPeerSynced(
  pairId: string,
  at: number,
  opts: { db?: LearningHubDB } = {},
): void {
  const db = opts.db ?? getDb()
  db.update(trustedPeers).set({ lastSyncAt: at }).where(eq(trustedPeers.pairId, pairId)).run()
}

/** True only when an active (not revoked) pair exists for the device (DISC-034 rule 5). */
export function isDeviceTrusted(deviceId: string, opts: { db?: LearningHubDB } = {}): boolean {
  const peer = getTrustedPeerByDevice(deviceId, opts)
  return peer !== null && peer.revokedAt === null
}
