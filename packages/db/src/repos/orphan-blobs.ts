/**
 * Attachment bytes nothing points at (spec 22.9 REL-1001, applied to `workspace_file_blobs`).
 *
 * Removing a file from the vault is a soft delete (`deleteWorkspaceFile`) and nothing in the
 * repository ever removes a blob, so the bytes of every attachment a person has deleted are still on
 * their disk. This module reads the reference surface once, bounded, and plans the blobs that no live
 * file row names.
 *
 * Two rules keep the reclaim safe, and the code says so at each one:
 *
 * 1. Only a live file row protects a hash. A reference from a page does not: a page that renders an
 *    attachment needs a live file row behind it, so a hash with no live file row cannot be rendering
 *    anywhere. The pages that name a deleted file are already showing a missing file, and they are
 *    reported as broken embeds rather than counted as protection.
 * 2. A truncated read plans nothing. `scanIncomplete` is set when any table read hit its row cap, and
 *    `planBlobReclaim` then refuses, because not knowing is not the same as knowing there is nothing.
 *
 * The reference scan itself is still read in full, because it answers the other direction: which live
 * pages name a file that is gone. What it deliberately does not cover, and therefore never reports:
 * pages whose row is gone, exports and vault archives on disk, published or shared copies, and any
 * reference that names a file by name rather than by id.
 */
import { and, eq, inArray, isNotNull, isNull } from 'drizzle-orm'
import {
  BLOB_SCAN_ROW_LIMIT,
  ORPHAN_BLOB_LIMIT,
  fileIdsInText,
  planBlobReclaim,
  type BlobFindings,
  type BlobReclaimPlan,
  type BrokenRef,
  type OrphanBlob,
} from '@learning-hub/core/integrity'
import { getDb, type LearningHubDB } from '../client'
import {
  workspaceBlocks,
  workspaceFileBlobs,
  workspaceFiles,
  workspacePageBodies,
  workspacePages,
} from '../schema'
import { withTransaction } from '../transaction'

/** One table read, plus whether it hit the row cap. */
function bounded<T>(rows: T[]): { rows: T[]; truncated: boolean } {
  return { rows: rows.slice(0, BLOB_SCAN_ROW_LIMIT), truncated: rows.length > BLOB_SCAN_ROW_LIMIT }
}

const readLimit = BLOB_SCAN_ROW_LIMIT + 1

interface ScanResult {
  findings: BlobFindings
}

function scan(db: LearningHubDB): ScanResult {
  // Five bounded reads. What keeps bytes alive is a live file row, so that is the read that decides;
  // the page reads answer the other direction.
  const fileRows = bounded(
    db
      .select({
        id: workspaceFiles.id,
        hash: workspaceFiles.hash,
        deletedAt: workspaceFiles.deletedAt,
      })
      .from(workspaceFiles)
      .limit(readLimit)
      .all(),
  )
  const blobs = bounded(
    db
      .select({ hash: workspaceFileBlobs.hash, bytes: workspaceFileBlobs.bytes })
      .from(workspaceFileBlobs)
      .limit(readLimit)
      .all(),
  )
  // Bodies and image blocks, joined to their page row so a reference from a page that no longer has
  // one cannot appear as a broken embed on a page nobody can open.
  const bodies = bounded(
    db
      .select({ pageId: workspacePageBodies.pageId, blocks: workspacePageBodies.blocks })
      .from(workspacePageBodies)
      .innerJoin(workspacePages, eq(workspacePageBodies.pageId, workspacePages.id))
      .limit(readLimit)
      .all(),
  )
  const blocks = bounded(
    db
      .select({ pageId: workspaceBlocks.pageId, props: workspaceBlocks.props })
      .from(workspaceBlocks)
      .innerJoin(workspacePages, eq(workspaceBlocks.pageId, workspacePages.id))
      .where(eq(workspaceBlocks.type, 'image'))
      .limit(readLimit)
      .all(),
  )
  const pageRows = bounded(
    db
      .select({ id: workspacePages.id, deletedAt: workspacePages.deletedAt })
      .from(workspacePages)
      .limit(readLimit)
      .all(),
  )

  // Truncation is checked on every read that decides the plan. A truncated page read only
  // under-reports broken embeds, which is why it is included: the report and the reclaim are one
  // answer, and half an answer is reported as half an answer.
  const scanIncomplete = [fileRows, blobs, bodies, blocks, pageRows].some((read) => read.truncated)

  // A hash is protected by one live file row and by nothing else (see the module comment).
  const protectedHashes = new Set<string>()
  const fileIdsByHash = new Map<string, string[]>()
  const hashByFileId = new Map<string, string>()
  const deletedFileIds = new Set<string>()
  for (const row of fileRows.rows) {
    hashByFileId.set(row.id, row.hash)
    fileIdsByHash.set(row.hash, [...(fileIdsByHash.get(row.hash) ?? []), row.id])
    if (row.deletedAt === null) protectedHashes.add(row.hash)
    else deletedFileIds.add(row.id)
  }

  const orphans: OrphanBlob[] = blobs.rows
    .filter((blob) => !protectedHashes.has(blob.hash))
    .map((blob) => ({
      hash: blob.hash,
      bytes: blob.bytes,
      fileIds: fileIdsByHash.get(blob.hash) ?? [],
    }))
    .sort((a, b) => b.bytes - a.bytes || a.hash.localeCompare(b.hash))
  // The payload lists the largest blobs only; the totals cover everything, so a capped run can say
  // how much it left for the next one.
  const listed = orphans.slice(0, ORPHAN_BLOB_LIMIT)

  // The other direction: a page that still exists naming a file it cannot render. Reported, never
  // repaired. A trashed page is left out: its embeds are not in front of anyone, and restoring it is
  // one click.
  const livePageIds = new Set(
    pageRows.rows.filter((row) => row.deletedAt === null).map((row) => row.id),
  )
  const pageRefs = new Map<string, Set<string>>()
  const addRef = (pageId: string, text: string) => {
    if (!livePageIds.has(pageId)) return
    for (const id of fileIdsInText(text))
      pageRefs.set(pageId, (pageRefs.get(pageId) ?? new Set()).add(id))
  }
  for (const row of bodies.rows) addRef(row.pageId, JSON.stringify(row.blocks ?? []))
  for (const row of blocks.rows) addRef(row.pageId, JSON.stringify(row.props ?? {}))

  const brokenRefs: BrokenRef[] = []
  for (const [pageId, ids] of [...pageRefs.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
    for (const fileId of [...ids].sort()) {
      // The lookup is deliberately not scoped to the page's workspace: an id that names a file in
      // another workspace is a different problem, and this report does not claim it.
      if (!hashByFileId.has(fileId)) brokenRefs.push({ pageId, fileId, reason: 'no-file-row' })
      else if (deletedFileIds.has(fileId))
        brokenRefs.push({ pageId, fileId, reason: 'file-deleted' })
    }
  }

  return {
    findings: {
      orphans: listed,
      totalBlobs: orphans.length,
      totalBytes: orphans.reduce((sum, blob) => sum + blob.bytes, 0),
      brokenRefs,
      scanIncomplete,
      reachedLimit: orphans.length > listed.length,
    },
  }
}

export function findOrphanBlobs(database: LearningHubDB = getDb()): BlobFindings {
  return scan(database).findings
}

export interface BlobReclaimResult {
  readonly before: BlobFindings
  readonly after: BlobFindings
  readonly plan: BlobReclaimPlan
  /** Blob rows removed. */
  readonly deletedBlobs: number
  /** Soft-deleted file rows removed with them, because the hash FK is NO ACTION. */
  readonly deletedFileRows: number
  /** Bytes the database actually gave back. */
  readonly bytes: number
}

/**
 * Reclaim the planned blobs. Refuses when the scan was truncated, and re-reads afterwards so the
 * answer is what it measured. The file rows that name a reclaimed hash are deleted first: they are
 * already deleted from the person's side, and the foreign key from `workspace_files.hash` to
 * `workspace_file_blobs.hash` is NO ACTION, so the blob cannot go while a tombstone names it.
 */
export function reclaimOrphanBlobs(
  database: LearningHubDB = getDb(),
  limit: number = ORPHAN_BLOB_LIMIT,
): BlobReclaimResult {
  const before = findOrphanBlobs(database)
  const plan = planBlobReclaim(before, limit)
  let deletedBlobs = 0
  let deletedFileRows = 0
  let bytes = 0
  if (plan.hashes.length > 0) {
    const hashes = [...plan.hashes]
    withTransaction((tx) => {
      // Counted from the rows that are actually there, not from the plan, so the screen reports
      // what the database gave back rather than what the plan hoped for.
      bytes = tx
        .select({ bytes: workspaceFileBlobs.bytes })
        .from(workspaceFileBlobs)
        .where(inArray(workspaceFileBlobs.hash, hashes))
        .all()
        .reduce((sum, row) => sum + row.bytes, 0)
      deletedFileRows = tx
        .delete(workspaceFiles)
        .where(and(inArray(workspaceFiles.hash, hashes), isNotNull(workspaceFiles.deletedAt)))
        .run().changes
      deletedBlobs = tx
        .delete(workspaceFileBlobs)
        .where(inArray(workspaceFileBlobs.hash, hashes))
        .run().changes
    }, database)
  }
  return {
    before,
    after: findOrphanBlobs(database),
    plan,
    deletedBlobs,
    deletedFileRows,
    bytes,
  }
}

/**
 * Reclaim the bytes of hashes the caller already knows it retired, scoped to those hashes: a page
 * purge takes its assets with it (PGS-004 rule 5) and does not pay for a whole-database scan every
 * time the trash is listed. The rule is the one above, unchanged: only a live file row protects a
 * hash, and a soft-deleted row goes with the blob because the hash foreign key is NO ACTION.
 */
export function reclaimBlobsForHashes(
  hashes: readonly string[],
  database: LearningHubDB = getDb(),
): { deletedFileRows: number; deletedBlobs: number; bytes: number } {
  const wanted = [...new Set(hashes)]
  let deletedFileRows = 0
  let deletedBlobs = 0
  let bytes = 0
  if (wanted.length === 0) return { deletedFileRows, deletedBlobs, bytes }
  withTransaction((tx) => {
    const live = tx
      .select({ hash: workspaceFiles.hash })
      .from(workspaceFiles)
      .where(and(inArray(workspaceFiles.hash, wanted), isNull(workspaceFiles.deletedAt)))
      .all()
    const protectedHashes = new Set(live.map((row) => row.hash))
    const reclaimable = wanted.filter((hash) => !protectedHashes.has(hash))
    if (reclaimable.length === 0) return
    bytes = tx
      .select({ bytes: workspaceFileBlobs.bytes })
      .from(workspaceFileBlobs)
      .where(inArray(workspaceFileBlobs.hash, reclaimable))
      .all()
      .reduce((sum, row) => sum + row.bytes, 0)
    deletedFileRows = tx
      .delete(workspaceFiles)
      .where(and(inArray(workspaceFiles.hash, reclaimable), isNotNull(workspaceFiles.deletedAt)))
      .run().changes
    deletedBlobs = tx
      .delete(workspaceFileBlobs)
      .where(inArray(workspaceFileBlobs.hash, reclaimable))
      .run().changes
  }, database)
  return { deletedFileRows, deletedBlobs, bytes }
}
