/**
 * The stored versions of a private vault item (spec 27.39 ENC-380 to ENC-389).
 *
 * The rules live in `packages/core/src/private-vault/versions.ts`: what a save writes, what the
 * count drops, which version a restore takes and what a list may show. This file only reads and
 * writes rows. Nothing here decrypts, and nothing here decides a rule twice.
 *
 * Every function takes the workspace id, so a caller cannot reach another workspace's history, and
 * a version is addressed by (workspace, item, version) rather than by its row id.
 */
import { and, asc, desc, eq, inArray } from 'drizzle-orm'
import { getDb, type LearningHubDB } from '../client'
import { vaultItemVersions } from '../schema'

export interface StoredVersion {
  id: string
  workspaceId: string
  vaultId: string
  itemId: string
  version: number
  savedAt: number
  authorName: string | null
  authorUnverified: boolean
  pinned: boolean
  restoredFrom: number | null
  fingerprint: string
  bytes: number
  iv: string
  ciphertext: string
  wrappedKeyIv: string
  wrappedKey: string
}

function toVersion(row: typeof vaultItemVersions.$inferSelect): StoredVersion {
  return {
    id: row.id,
    workspaceId: row.workspaceId,
    vaultId: row.vaultId,
    itemId: row.itemId,
    version: row.version,
    savedAt: row.savedAt,
    authorName: row.authorName ?? null,
    authorUnverified: row.authorUnverified === 1,
    pinned: row.pinned === 1,
    restoredFrom: row.restoredFrom ?? null,
    fingerprint: row.fingerprint,
    bytes: row.bytes,
    iv: row.iv,
    ciphertext: row.ciphertext,
    wrappedKeyIv: row.wrappedKeyIv,
    wrappedKey: row.wrappedKey,
  }
}

/** Every version of one item, newest first, metadata and ciphertext in one read. */
export function listVersions(
  workspaceId: string,
  itemId: string,
  opts: { db?: LearningHubDB } = {},
): StoredVersion[] {
  const db = opts.db ?? getDb()
  return db
    .select()
    .from(vaultItemVersions)
    .where(
      and(eq(vaultItemVersions.workspaceId, workspaceId), eq(vaultItemVersions.itemId, itemId)),
    )
    .orderBy(desc(vaultItemVersions.version))
    .all()
    .map(toVersion)
}

/** The newest version of one item, or null when the item has none. */
export function currentVersion(
  workspaceId: string,
  itemId: string,
  opts: { db?: LearningHubDB } = {},
): StoredVersion | null {
  const db = opts.db ?? getDb()
  const row = db
    .select()
    .from(vaultItemVersions)
    .where(
      and(eq(vaultItemVersions.workspaceId, workspaceId), eq(vaultItemVersions.itemId, itemId)),
    )
    .orderBy(desc(vaultItemVersions.version))
    .limit(1)
    .get()
  return row ? toVersion(row) : null
}

/**
 * Write one version row. The unique index on (item, version) is what stops two devices from
 * writing the same number twice; the caller retries with the next number.
 */
export function insertVersion(
  row: StoredVersion,
  opts: { db?: LearningHubDB } = {},
): StoredVersion {
  const db = opts.db ?? getDb()
  db.insert(vaultItemVersions)
    .values({
      id: row.id,
      workspaceId: row.workspaceId,
      vaultId: row.vaultId,
      itemId: row.itemId,
      version: row.version,
      savedAt: row.savedAt,
      authorName: row.authorName,
      authorUnverified: row.authorUnverified ? 1 : 0,
      pinned: row.pinned ? 1 : 0,
      restoredFrom: row.restoredFrom,
      fingerprint: row.fingerprint,
      bytes: row.bytes,
      iv: row.iv,
      ciphertext: row.ciphertext,
      wrappedKeyIv: row.wrappedKeyIv,
      wrappedKey: row.wrappedKey,
    })
    .run()
  return row
}

/** Pin or unpin one version. Pinning never removes anything; the count decides that. */
export function setVersionPinned(
  workspaceId: string,
  itemId: string,
  version: number,
  pinned: boolean,
  opts: { db?: LearningHubDB } = {},
): void {
  const db = opts.db ?? getDb()
  db.update(vaultItemVersions)
    .set({ pinned: pinned ? 1 : 0 })
    .where(
      and(
        eq(vaultItemVersions.workspaceId, workspaceId),
        eq(vaultItemVersions.itemId, itemId),
        eq(vaultItemVersions.version, version),
      ),
    )
    .run()
}

/** Destroy one version's ciphertext by removing its row. Returns whether a row went. */
export function deleteVersion(
  workspaceId: string,
  itemId: string,
  version: number,
  opts: { db?: LearningHubDB } = {},
): boolean {
  const db = opts.db ?? getDb()
  const before = db
    .select({ id: vaultItemVersions.id })
    .from(vaultItemVersions)
    .where(
      and(
        eq(vaultItemVersions.workspaceId, workspaceId),
        eq(vaultItemVersions.itemId, itemId),
        eq(vaultItemVersions.version, version),
      ),
    )
    .all()
  if (before.length === 0) return false
  db.delete(vaultItemVersions)
    .where(
      and(
        eq(vaultItemVersions.workspaceId, workspaceId),
        eq(vaultItemVersions.itemId, itemId),
        eq(vaultItemVersions.version, version),
      ),
    )
    .run()
  return true
}

/** Deleting an item deletes its whole history in the same operation (ENC-380 rule 6). */
export function deleteVersionsForItem(
  workspaceId: string,
  itemId: string,
  opts: { db?: LearningHubDB } = {},
): number {
  const db = opts.db ?? getDb()
  const rows = db
    .select({ version: vaultItemVersions.version })
    .from(vaultItemVersions)
    .where(
      and(eq(vaultItemVersions.workspaceId, workspaceId), eq(vaultItemVersions.itemId, itemId)),
    )
    .all()
  if (rows.length === 0) return 0
  db.delete(vaultItemVersions)
    .where(
      and(eq(vaultItemVersions.workspaceId, workspaceId), eq(vaultItemVersions.itemId, itemId)),
    )
    .run()
  return rows.length
}

/**
 * Drop the oldest unpinned versions until the item keeps `keep` of them, and return the numbers
 * that went. A pinned version is skipped, which is what makes pinning worth doing (ENC-1079
 * rule 4). The newest version is never dropped.
 */
export function pruneVersions(
  workspaceId: string,
  itemId: string,
  keep: number,
  opts: { db?: LearningHubDB } = {},
): number[] {
  const db = opts.db ?? getDb()
  const rows = db
    .select()
    .from(vaultItemVersions)
    .where(
      and(eq(vaultItemVersions.workspaceId, workspaceId), eq(vaultItemVersions.itemId, itemId)),
    )
    .orderBy(asc(vaultItemVersions.version))
    .all()
  const newest = rows.reduce((max, row) => Math.max(max, row.version), 0)
  const droppable = rows.filter((row) => row.pinned !== 1 && row.version !== newest)
  const excess = Math.max(0, rows.length - Math.max(1, Math.trunc(keep)))
  const drop = droppable.slice(0, excess).map((row) => row.version)
  if (drop.length === 0) return []
  db.delete(vaultItemVersions)
    .where(
      and(
        eq(vaultItemVersions.workspaceId, workspaceId),
        eq(vaultItemVersions.itemId, itemId),
        inArray(vaultItemVersions.version, drop),
      ),
    )
    .run()
  return drop
}
