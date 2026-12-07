/**
 * Learning HUB: what the app's own files take, split the way 08.39 AMB-3700
 * rule 2 asks for - packs, records and cache.
 *
 * Pure and runtime-neutral: the caller measures the files and hands the byte
 * counts here. Nothing is uploaded and nothing is guessed; a count that is not
 * a finite, non-negative number is ignored rather than counted as zero bytes
 * of something.
 *
 * This is the ambient focus surface's split. The pages surface keeps its own
 * buckets (pages, attachments, previews, queue) in
 * `packages/core/src/pages/storage-pressure.ts`; the two are different
 * surfaces with different buckets, and neither replaces the other.
 */

export const STORAGE_BUCKETS = ['packs', 'records', 'cache'] as const
export type StorageBucket = (typeof STORAGE_BUCKETS)[number]

/** One measured thing, and which bucket it belongs to. */
export interface MeasuredStorageEntry {
  bucket: StorageBucket
  bytes: number
}

export interface StorageBreakdown {
  packs: number
  records: number
  cache: number
  /** The three buckets added up: the total the app uses. */
  total: number
}

const ZERO: StorageBreakdown = { packs: 0, records: 0, cache: 0, total: 0 }

/**
 * Sum measured entries into the three buckets and a total. Entries with a
 * negative, NaN or infinite byte count are skipped, so a broken measurement
 * can never make the app look larger or smaller than it is.
 */
export function storageBreakdown(entries: readonly MeasuredStorageEntry[]): StorageBreakdown {
  const out: StorageBreakdown = { ...ZERO }
  for (const entry of entries) {
    if (!Number.isFinite(entry.bytes) || entry.bytes <= 0) continue
    out[entry.bucket] += entry.bytes
  }
  out.total = out.packs + out.records + out.cache
  return out
}
