/**
 * Learning HUB, peer identity repository (migration 422, spec 26 DISC-003/DISC-007/DISC-008).
 *
 * Storage only. Name validation, NFC normalization and the octet budget live in
 * `@learning-hub/core/discovery/naming`; this keeps the identity that passed them.
 *
 * Rules encoded here:
 * - One row per install. Its absence means no identity has been stored yet, and the caller then
 *   offers the default name (DISC-003).
 * - `device_id` is written once and never replaced: a rename keeps the logical peer id stable
 *   (DISC-003 rule 7). A reinstall starts a new database, which is what rotates it (DISC-008).
 * - A rename stores the name and the conflict suffix together, so the pair always matches what the
 *   device actually advertised (DISC-003 rules 4 and 6).
 */
import { eq } from 'drizzle-orm'
import { getDb, type LearningHubDB } from '../client'
import { peerIdentity, type PeerIdentityRow } from '../schema'

type Opts = { db?: LearningHubDB; now?: Date }

/** The single row this table holds; the id is fixed so a second row can never appear. */
export const PEER_IDENTITY_ID = 'default'

export interface PeerIdentityInput {
  /** Opaque stable device id hash (hex), never a serial or MAC (DISC-008 rule 5). */
  deviceId: string
  /** The advertised instance name (DISC-007). */
  displayName: string
  /** 0 for the chosen name, N for the Nth granted conflict suffix. */
  nameConflictSuffix?: number
}

export type EnsurePeerIdentityResult = { identity: PeerIdentityRow; created: boolean }

export function getPeerIdentity(opts: Opts = {}): PeerIdentityRow | undefined {
  const db = opts.db ?? getDb()
  return db.select().from(peerIdentity).where(eq(peerIdentity.id, PEER_IDENTITY_ID)).get()
}

/**
 * Read the stored identity, or store the one given. An existing row wins: a second startup must not
 * silently replace a name the user chose or a device id peers already know.
 */
export function ensurePeerIdentity(
  input: PeerIdentityInput,
  opts: Opts = {},
): EnsurePeerIdentityResult {
  const db = opts.db ?? getDb()
  const prev = getPeerIdentity({ db })
  if (prev) return { identity: prev, created: false }
  const identity = db
    .insert(peerIdentity)
    .values({
      id: PEER_IDENTITY_ID,
      deviceId: input.deviceId,
      displayName: input.displayName,
      nameConflictSuffix: input.nameConflictSuffix ?? 0,
      updatedAt: (opts.now ?? new Date()).toISOString(),
    })
    .returning()
    .get()
  return { identity, created: true }
}

/**
 * Store a new display name, with the suffix the network granted it. The device id is untouched, so
 * peers that already know this install keep recognising it (DISC-003 rule 7).
 */
export function renamePeerIdentity(
  displayName: string,
  nameConflictSuffix: number,
  opts: Opts = {},
): PeerIdentityRow {
  const db = opts.db ?? getDb()
  const prev = getPeerIdentity({ db })
  if (!prev) {
    throw new Error('peer identity has not been stored yet; call ensurePeerIdentity first')
  }
  return db
    .update(peerIdentity)
    .set({
      displayName,
      nameConflictSuffix,
      updatedAt: (opts.now ?? new Date()).toISOString(),
    })
    .where(eq(peerIdentity.id, PEER_IDENTITY_ID))
    .returning()
    .get()
}

/** Remove the stored identity. Only a full local reset has any reason to call this. */
export function clearPeerIdentity(opts: Opts = {}): number {
  const db = opts.db ?? getDb()
  return db.delete(peerIdentity).returning().all().length
}
