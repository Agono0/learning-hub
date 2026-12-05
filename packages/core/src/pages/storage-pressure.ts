/**
 * Storage pressure levels and cleanup plan (spec PGS-355).
 */

export const STORAGE_WARN_RATIO = 0.8
export const STORAGE_ERROR_RATIO = 0.95
export const STORAGE_POLL_MS = 10 * 60 * 1000
export const OFFLINE_SPACE_MAX_BYTES = 200 * 1024 * 1024

export type StoragePressure = 'unknown' | 'ok' | 'warning' | 'error'

export function storagePressure(
  usage: number | undefined,
  quota: number | undefined,
): StoragePressure {
  if (usage === undefined || quota === undefined || quota <= 0) return 'unknown'
  const r = usage / quota
  if (r >= STORAGE_ERROR_RATIO) return 'error'
  if (r >= STORAGE_WARN_RATIO) return 'warning'
  return 'ok'
}

export type StorageCategory = 'pages' | 'attachments' | 'previews' | 'queue'

export interface StorageEntry {
  category: StorageCategory
  bytes: number
  /** Pinned available offline: never cleared. */
  pinnedOffline?: boolean
}

/** What cleanup may clear: cached attachments and previews, never the queue or pinned items (rules 3 and 4). */
export function cleanupPlan(entries: readonly StorageEntry[]): {
  clear: StorageEntry[]
  freedBytes: number
} {
  const clear = entries.filter(
    (e) => (e.category === 'attachments' || e.category === 'previews') && !e.pinnedOffline,
  )
  return { clear, freedBytes: clear.reduce((n, e) => n + e.bytes, 0) }
}

/** Sum bytes per category for the settings list (rule 6). */
export function storageByCategory(
  entries: readonly StorageEntry[],
): Record<StorageCategory, number> {
  const out: Record<StorageCategory, number> = { pages: 0, attachments: 0, previews: 0, queue: 0 }
  for (const e of entries) out[e.category] += e.bytes
  return out
}

/** Marking a space offline is allowed up to 200 MB (rule 5); over it the person must choose what to keep. */
export function canMarkOffline(spaceBytes: number): { ok: true } | { ok: false; overBy: number } {
  return spaceBytes <= OFFLINE_SPACE_MAX_BYTES
    ? { ok: true }
    : { ok: false, overBy: spaceBytes - OFFLINE_SPACE_MAX_BYTES }
}

/** A full store keeps the queue in memory and warns that closing the tab loses it (rule 8). */
export function queueStorage(
  pressure: StoragePressure,
  writeFailed: boolean,
): 'disk' | 'memory-with-warning' {
  return pressure === 'error' && writeFailed ? 'memory-with-warning' : 'disk'
}

/** Ask for persistent storage once (rule 7). */
export function shouldAskPersistent(granted: boolean, askedBefore: boolean): boolean {
  return !granted && !askedBefore
}
