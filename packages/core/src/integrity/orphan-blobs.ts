/**
 * Attachment bytes nothing points at (spec 22.9 REL-1001, applied to `workspace_file_blobs`).
 *
 * A page stores an attachment as an image block whose address is `lh-file:<file id>`
 * (`packages/core/src/vault/embeds.ts`). The bytes live once per content hash in
 * `workspace_file_blobs`, and `workspace_files` names the hash. Removing a file from the vault is a
 * soft delete: the row keeps its hash, the bytes stay, and nothing in the repository ever deletes a
 * blob. So every attachment a person has ever deleted is still on their disk, and in a local-first
 * app that disk is their own.
 *
 * This module is the pure half: it reads what a scan found and plans what may go.
 *
 * The rule is one line and it is what makes the reclaim safe: **a blob is reclaimable when no live
 * file row names its hash.** A reference from a page does not protect bytes by itself, and that is
 * deliberate: a page that renders an attachment needs a live file row behind it, so taking the bytes
 * of a hash with no live file row can never break an embed that works. The embeds that name a
 * deleted file are already showing a missing file before anything is reclaimed, and the scan reports
 * them instead of hiding them.
 *
 * The other rule is about not knowing: when a read hits its row cap the scan is incomplete, and an
 * incomplete scan plans nothing. Not knowing is not the same as knowing there is nothing.
 *
 * The other direction is reported and never repaired: a live page naming a file id that has no row, or
 * whose row the person deleted, is a broken image in someone's note. Deleting the block would be the
 * wrong fix.
 */

/** The most blobs one run reclaims, so a reclaim is a step and not a sweep (REL-1004 rule 2). */
export const ORPHAN_BLOB_LIMIT = 200

/** How many rows one table read may return before the scan stops trusting itself. */
export const BLOB_SCAN_ROW_LIMIT = 20_000

/**
 * An attachment address as a body or a block stores it: `](lh-file:<id>)` in markdown, or
 * `"lh-file:<id>"` as a serialized `src` value. Anchored to those two shapes so a link to some
 * other site whose URL happens to contain the scheme is not read as an attachment.
 */
export const FILE_EMBED_PATTERN = /(?:\(|")\s*lh-file:([0-9A-Za-z_-]{1,64})/g

/** Every attachment id a block or body names, deduped and sorted. */
export function fileIdsInText(text: string): string[] {
  const ids = new Set<string>()
  for (const match of text.matchAll(FILE_EMBED_PATTERN)) {
    const id = match[1]
    if (id) ids.add(id)
  }
  return [...ids].sort()
}

/** One blob the scan believes nothing needs, with the file rows that used to name it. */
export interface OrphanBlob {
  readonly hash: string
  readonly bytes: number
  /** The soft-deleted file rows that name this hash. They go with the blob. */
  readonly fileIds: readonly string[]
}

/**
 * Why a page's embed shows nothing. Two reasons, because the foreign key from `workspace_files.hash`
 * to `workspace_file_blobs.hash` makes a file row without bytes impossible: the only ways an embed
 * loses its file are a row that is not there and a row the person deleted.
 */
export type BrokenRefReason = 'no-file-row' | 'file-deleted'

export interface BrokenRef {
  readonly pageId: string
  readonly fileId: string
  readonly reason: BrokenRefReason
}

export interface BlobFindings {
  /** Reclaimable blobs, largest first, listed up to {@link ORPHAN_BLOB_LIMIT}. */
  readonly orphans: readonly OrphanBlob[]
  /** Every reclaimable blob the scan found, listed or not, so a capped run can say what it left. */
  readonly totalBlobs: number
  /** Every byte the scan found reclaimable, listed or not. */
  readonly totalBytes: number
  /** Live page embeds that cannot render. Reported only. */
  readonly brokenRefs: readonly BrokenRef[]
  /** True when a read hit its row cap, so the scan cannot be trusted to delete anything. */
  readonly scanIncomplete: boolean
  /** True when more orphans exist than were listed. */
  readonly reachedLimit: boolean
}

export const EMPTY_BLOB_FINDINGS: BlobFindings = {
  orphans: [],
  totalBlobs: 0,
  totalBytes: 0,
  brokenRefs: [],
  scanIncomplete: false,
  reachedLimit: false,
}

export interface BlobSummary {
  readonly blobs: number
  readonly bytes: number
  readonly brokenRefs: number
  readonly scanIncomplete: boolean
  readonly reachedLimit: boolean
}

export function summarizeOrphanBlobs(findings: BlobFindings): BlobSummary {
  return {
    blobs: findings.totalBlobs,
    bytes: findings.totalBytes,
    brokenRefs: findings.brokenRefs.length,
    scanIncomplete: findings.scanIncomplete,
    reachedLimit: findings.reachedLimit,
  }
}

export interface BlobReclaimPlan {
  /** Blob hashes to delete, largest first, capped. */
  readonly hashes: readonly string[]
  /** The soft-deleted file rows that name them and must go first (the FK is NO ACTION). */
  readonly fileIds: readonly string[]
  /** Bytes the plan frees, counted from the blobs it will actually delete. */
  readonly bytes: number
  /** Blobs the cap left for a later run, counted from everything the scan found. */
  readonly deferred: number
  /** One line per blob, ids and sizes only, never content. */
  readonly record: readonly string[]
  /** Set when the plan is empty because the scan was truncated. Nothing is planned then. */
  readonly refused: 'scan-incomplete' | null
}

/**
 * Plan the reclaim. An incomplete scan plans nothing and says why; a complete one takes the largest
 * blobs first, so a capped run frees as much as it can, and states what it left.
 */
export function planBlobReclaim(
  findings: BlobFindings,
  limit: number = ORPHAN_BLOB_LIMIT,
): BlobReclaimPlan {
  if (findings.scanIncomplete) {
    return {
      hashes: [],
      fileIds: [],
      bytes: 0,
      deferred: 0,
      record: [],
      refused: 'scan-incomplete',
    }
  }
  const cap = Math.max(0, Math.floor(limit))
  const ordered = [...findings.orphans].sort(
    (a, b) => b.bytes - a.bytes || a.hash.localeCompare(b.hash),
  )
  const kept = ordered.slice(0, cap)
  return {
    hashes: kept.map((blob) => blob.hash),
    fileIds: kept.flatMap((blob) => [...blob.fileIds]),
    bytes: kept.reduce((sum, blob) => sum + blob.bytes, 0),
    deferred: Math.max(0, findings.totalBlobs - kept.length),
    record: kept.map(
      (blob) =>
        `delete blob ${blob.hash.slice(0, 12)}: ${blob.bytes} bytes, no live file row names it`,
    ),
    refused: null,
  }
}

/** Bytes as a person reads them, for a screen that has to say how much came back. */
export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B'
  const units = ['B', 'KB', 'MB', 'GB']
  let value = bytes
  let unit = 0
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024
    unit += 1
  }
  const rounded = value >= 10 || unit === 0 ? Math.round(value) : Math.round(value * 10) / 10
  return `${rounded} ${units[unit]}`
}
