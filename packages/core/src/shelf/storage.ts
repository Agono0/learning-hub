/**
 * Storage management (spec 18.66 SHL-005 and SHL-008 case 3).
 *
 * Removing a document from the shelf removes the file, never the reader's work: annotations are kept for a grace
 * period so re-adding the same document puts them back.
 */

/** SHL-008 case 3: a removed document's annotations survive this long. */
export const ANNOTATION_GRACE_DAYS = 30

export interface ShelfStorageRow {
  id: string
  bytes: number
  hasDownload: boolean
  annotations: number
}

export interface StorageSummary {
  totalBytes: number
  downloadableBytes: number
  rows: { id: string; bytes: number; canFree: boolean }[]
}

/** SHL-008 case 3: a zero byte document is rejected by name rather than counted as free space. */
export class ZeroByteDocumentError extends Error {
  constructor(readonly id: string) {
    super(`document ${id} has no bytes`)
    this.name = 'ZeroByteDocumentError'
  }
}

export function storageSummary(rows: readonly ShelfStorageRow[]): StorageSummary {
  let totalBytes = 0
  let downloadableBytes = 0
  const out: StorageSummary['rows'] = []
  for (const row of rows) {
    if (row.bytes <= 0) throw new ZeroByteDocumentError(row.id)
    totalBytes += row.bytes
    if (row.hasDownload) downloadableBytes += row.bytes
    out.push({ id: row.id, bytes: row.bytes, canFree: row.hasDownload })
  }
  out.sort((a, b) => b.bytes - a.bytes || a.id.localeCompare(b.id))
  return { totalBytes, downloadableBytes, rows: out }
}

export interface RemovalResult {
  rows: ShelfStorageRow[]
  freedBytes: number
  /** Rule 2: what was kept, so the screen can say so plainly. */
  keptAnnotations: number
}

/**
 * Rule 2: remove the download, keep the notes. Rule 4: the caller is warned before this runs; this function
 * itself never deletes annotations.
 */
export function removeDownload(rows: readonly ShelfStorageRow[], id: string): RemovalResult {
  const row = rows.find((r) => r.id === id)
  if (!row || !row.hasDownload)
    return { rows: [...rows], freedBytes: 0, keptAnnotations: row?.annotations ?? 0 }
  return {
    rows: rows.map((r) => (r.id === id ? { ...r, hasDownload: false, bytes: 0 } : r)),
    freedBytes: row.bytes,
    keptAnnotations: row.annotations,
  }
}

/** Rule 3: delete everything downloaded, still keeping the notes. */
export function deleteAllDownloads(rows: readonly ShelfStorageRow[]): RemovalResult {
  let freed = 0
  const kept = rows.reduce((n, r) => n + r.annotations, 0)
  const next = rows.map((r) => {
    if (!r.hasDownload) return r
    freed += r.bytes
    return { ...r, hasDownload: false, bytes: 0 }
  })
  return { rows: next, freedBytes: freed, keptAnnotations: kept }
}

/** SHL-008 case 3: re-adding inside the grace period brings the annotations back. */
export function restoreAnnotations(
  removed: { annotations: number; removedAt: number },
  nowMs: number,
): { restored: number; expired: boolean } {
  const ageDays = (nowMs - removed.removedAt) / 86_400_000
  if (ageDays > ANNOTATION_GRACE_DAYS) return { restored: 0, expired: true }
  return { restored: removed.annotations, expired: false }
}

/** Rule 4: the warning before a delete, as a sentence the screen can show without inventing one. */
export function deleteWarning(
  rows: readonly ShelfStorageRow[],
  ids: readonly string[],
): {
  key: string
  params: Record<string, string | number>
} {
  const target = new Set(ids)
  const selected = rows.filter((r) => target.has(r.id))
  const bytes = selected.reduce((n, r) => n + r.bytes, 0)
  const annotations = selected.reduce((n, r) => n + r.annotations, 0)
  return {
    key: 'l6y.shelf.deleteWarning',
    params: {
      count: selected.length,
      bytes: String(bytes),
      annotations: String(annotations),
    },
  }
}
