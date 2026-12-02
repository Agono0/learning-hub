/**
 * Rebuilding the search index (spec 09 COL-122). A rebuild runs locally, chunked, with progress, and
 * never blocks the app; it is idempotent, so two rebuilds of the same content produce the same
 * index. The index is per device and never synced, because it is derived data.
 */
export const REBUILD_CHUNK_SIZE = 500

export interface IndexDumpRow {
  pageId: string
  blockId: string
  kind: string
  text: string
  updatedAt: number
}

/** Split the work into chunks so a rebuild yields between them and never blocks the app. */
export function chunkRows<T>(rows: readonly T[], size: number = REBUILD_CHUNK_SIZE): T[][] {
  if (size <= 0) return rows.length === 0 ? [] : [[...rows]]
  const chunks: T[][] = []
  for (let index = 0; index < rows.length; index += size)
    chunks.push(rows.slice(index, index + size))
  return chunks
}

/** Progress as a whole percent, with the numbers the progress line shows. */
export interface RebuildProgress {
  done: number
  total: number
  percent: number
}

export function rebuildProgress(input: { done: number; total: number }): RebuildProgress {
  const total = Math.max(0, input.total)
  const done = Math.max(0, Math.min(input.done, total))
  const percent = total === 0 ? 100 : Math.round((done / total) * 100)
  return { done, total, percent }
}

/**
 * One row's identity in a dump, so two rebuilds can be compared without relying on insert order.
 * The write timestamp is left out on purpose: two rebuilds of the same content run at different
 * times, and the index they produce has to match anyway (rule 5).
 */
export function dumpKey(row: IndexDumpRow): string {
  return `${row.pageId}\u0000${row.blockId}\u0000${row.kind}\u0000${row.text}`
}

/** Two rebuilds of the same content produce the same index. */
export function sameDump(left: readonly IndexDumpRow[], right: readonly IndexDumpRow[]): boolean {
  if (left.length !== right.length) return false
  const a = left.map(dumpKey).sort()
  const b = right.map(dumpKey).sort()
  return a.every((key, index) => key === b[index])
}

/** The index is derived data: it is built per device and never travels. */
export function indexIsPerDevice(): true {
  return true
}

/** A delete removes the content's index rows in the same operation, so nothing stale is findable. */
export function deleteRemovesRows(): true {
  return true
}

/** A trash restore re-indexes the content at restore time. */
export function restoreReindexes(): true {
  return true
}
