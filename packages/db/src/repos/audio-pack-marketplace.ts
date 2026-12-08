/**
 * The sound pack marketplace store (AUDIO-1): publish a pack or a new version of one, list the
 * listings, withdraw one.
 *
 * The rules are in `packages/core/src/audio/marketplace`; this file holds the rows. What it
 * guarantees:
 *
 * - A submission is stored only when the review accepts it, and a refused one writes nothing, so a
 *   refusal leaves the previous version current (AMB-3802 rule 5).
 * - A new version of an existing pack is judged against the version it replaces, and a version
 *   number that does not go up is refused.
 * - The listing row and the version row are written in one transaction.
 * - A withdrawal sets the state and never deletes anything (AMB-3803 rule 1).
 */
import { and, asc, eq } from 'drizzle-orm'
import {
  licenseOf,
  reviewSubmission,
  reviewUpdate,
  type PackSubmission,
  type ReviewRefusal,
  type StoredVersion,
} from '@learning-hub/core/audio/marketplace/index'
import type { ChangeRefusal } from '@learning-hub/core/audio/pack-updates/change-rules'
import type { WithdrawalState } from '@learning-hub/core/audio/pack-updates/withdrawal'
import { getDb, type LearningHubDB } from '../client'
import {
  audioPackListings,
  audioPackVersions,
  type AudioPackListingRow,
  type AudioPackVersionRow,
} from '../schema'
import { withTransaction } from '../transaction'

export type PublishPackResult =
  | { ok: true; listing: AudioPackListingRow; version: number; changeNote: string | null }
  | { ok: false; refusals: ReviewRefusal[]; changeRefusals: ChangeRefusal[] }

/** Every listing, oldest first, so the list is stable across reloads. */
export function listAudioPackListings(db: LearningHubDB = getDb()): AudioPackListingRow[] {
  return db.select().from(audioPackListings).orderBy(asc(audioPackListings.createdAt)).all()
}

export function getAudioPackListing(
  packId: string,
  db: LearningHubDB = getDb(),
): AudioPackListingRow | undefined {
  return db.select().from(audioPackListings).where(eq(audioPackListings.packId, packId)).get()
}

function storedFrom(
  row: AudioPackVersionRow,
  listing: Pick<AudioPackListingRow, 'kind' | 'author'>,
): StoredVersion {
  return {
    version: row.version,
    kind: listing.kind as 'sound' | 'scene',
    author: listing.author,
    manifest: JSON.parse(row.manifest) as StoredVersion['manifest'],
    peakDb: row.peakDb,
    maxTransientDb: row.maxTransientDb,
    loopPoints: JSON.parse(row.loopPoints) as StoredVersion['loopPoints'],
  }
}

/** The version a listing currently points at, as the update rules read it. */
export function getCurrentAudioPackVersion(
  packId: string,
  db: LearningHubDB = getDb(),
): StoredVersion | undefined {
  const listing = getAudioPackListing(packId, db)
  if (!listing) return undefined
  const row = db
    .select()
    .from(audioPackVersions)
    .where(
      and(
        eq(audioPackVersions.packId, packId),
        eq(audioPackVersions.version, listing.currentVersion),
      ),
    )
    .get()
  return row ? storedFrom(row, listing) : undefined
}

/**
 * Reviews and, when accepted, stores a pack or a new version of one.
 *
 * `workspaceId` is the workspace publishing it, recorded on a new listing so a withdrawal can be
 * checked against the same workspace (#7420). A new version of a listing that already exists keeps
 * the owner that listing was created with.
 */
export function publishAudioPack(
  submission: PackSubmission,
  opts: { workspaceId?: string } = {},
  db: LearningHubDB = getDb(),
): PublishPackResult {
  const review = reviewSubmission(submission)
  if (!review.accepted || !review.manifest) {
    return { ok: false, refusals: review.refusals, changeRefusals: [] }
  }
  const manifest = review.manifest
  const loopPoints: Record<string, [number, number]> = {}
  for (const layer of submission.declaration.layers ?? []) {
    if (layer.loopStart !== undefined && layer.loopEnd !== undefined) {
      loopPoints[layer.file] = [layer.loopStart, layer.loopEnd]
    }
  }
  const next: StoredVersion = {
    version: manifest.version,
    kind: submission.declaration.kind,
    author: manifest.author ?? '',
    manifest,
    peakDb: submission.peakDb,
    maxTransientDb: submission.maxTransientDb,
    loopPoints,
  }
  const existing = getAudioPackListing(manifest.id, db)
  let changeNote: string | null = null
  if (existing) {
    const before = getCurrentAudioPackVersion(manifest.id, db)
    if (existing.state !== 'available') {
      return {
        ok: false,
        refusals: [{ key: 'audioPacks.refuse.withdrawn', params: { packId: manifest.id } }],
        changeRefusals: [],
      }
    }
    if (!before || manifest.version <= before.version) {
      return {
        ok: false,
        refusals: [
          {
            key: 'audioPacks.refuse.versionNotHigher',
            params: { version: manifest.version, current: existing.currentVersion },
          },
        ],
        changeRefusals: [],
      }
    }
    const verdict = reviewUpdate(before, next)
    if (!verdict.allowed) return { ok: false, refusals: [], changeRefusals: verdict.refusals }
    changeNote = verdict.allowedChanges.length > 0 ? verdict.allowedChanges.join(', ') : null
  }
  const nowIso = new Date().toISOString()
  const sizeBytes = manifest.files.reduce((sum, f) => sum + f.bytes, 0)
  withTransaction((tx) => {
    tx.insert(audioPackVersions)
      .values({
        packId: manifest.id,
        version: manifest.version,
        manifest: JSON.stringify(manifest),
        sizeBytes,
        peakDb: submission.peakDb,
        maxTransientDb: submission.maxTransientDb,
        loopPoints: JSON.stringify(loopPoints),
        changeNote,
        publishedAt: nowIso,
      })
      .run()
    if (existing) {
      tx.update(audioPackListings)
        .set({
          name: manifest.name,
          license: licenseOf(manifest),
          currentVersion: manifest.version,
          updatedAt: nowIso,
        })
        .where(eq(audioPackListings.packId, manifest.id))
        .run()
    } else {
      tx.insert(audioPackListings)
        .values({
          packId: manifest.id,
          kind: next.kind,
          name: manifest.name,
          author: next.author,
          license: licenseOf(manifest),
          currentVersion: manifest.version,
          state: 'available',
          createdAt: nowIso,
          updatedAt: nowIso,
          ...(opts.workspaceId ? { workspaceId: opts.workspaceId } : {}),
        })
        .run()
    }
  }, db)
  const listing = getAudioPackListing(manifest.id, db)!
  return { ok: true, listing, version: manifest.version, changeNote }
}

/**
 * Withdraws a listing. A safety withdrawal is the only kind that disables an installed pack.
 *
 * `workspaceId` is the workspace asking. A listing belongs to the workspace that published it, so a
 * listing from another one is answered as if it were not there - the caller learns nothing from the
 * id, and cannot take another tenant's pack off the marketplace (#7420).
 */
export function withdrawAudioPack(
  packId: string,
  safety: boolean,
  opts: { workspaceId?: string } = {},
  db: LearningHubDB = getDb(),
): AudioPackListingRow | undefined {
  const existing = getAudioPackListing(packId, db)
  if (!existing) return undefined
  if (opts.workspaceId !== undefined && existing.workspaceId !== opts.workspaceId) return undefined
  const state: WithdrawalState = safety ? 'withdrawn_safety' : 'withdrawn'
  // A safety withdrawal is never downgraded to an ordinary one by a later call.
  if (existing.state === 'withdrawn_safety') return existing
  const nowIso = new Date().toISOString()
  db.update(audioPackListings)
    .set({ state, withdrawnAt: nowIso, updatedAt: nowIso })
    .where(eq(audioPackListings.packId, packId))
    .run()
  return getAudioPackListing(packId, db)
}
