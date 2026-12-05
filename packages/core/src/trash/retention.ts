/**
 * Trash retention (HIS-004): one window for every deletable type.
 *
 * Before this module the window lived only in `tasks/trash.ts`, so every other
 * deletable type had no stated retention and no way to show the days left. The
 * window is now one constant, and the maths here is type-agnostic: an entry is
 * anything with a `deletedAt` stamp, which is the shape HIS-001 stores.
 *
 * Time is UTC milliseconds throughout. A daylight saving change moves the local
 * clock, never the count, because the count is `deletedAt + window - now` in ms
 * and is only rendered in the user's zone by the surface.
 *
 * Fail closed: a corrupt or missing stamp counts as expired, matching the
 * task trash behaviour, so a bad row is purged instead of rendering rot.
 */

/** How long any deleted object stays restorable. The one constant (HIS-004 rule 1). */
export const TRASH_RETENTION_DAYS = 30

/** Milliseconds in a day. */
export const DAY_MS = 86_400_000

/** The retention window in milliseconds. */
export const TRASH_RETENTION_MS = TRASH_RETENTION_DAYS * DAY_MS

/** A deletion stamp as stored: an ISO string, or null/undefined when missing. */
export type RetentionStamp = string | null | undefined

/** The minimum an entry needs for the retention rules. */
export interface RetentionEntry {
  deletedAt: RetentionStamp
  /** Snapshot size in bytes, when the caller knows it (used by the purge report). */
  snapshotBytes?: number
}

/** True when the stamp is missing or cannot be parsed. */
export function isCorruptStamp(deletedAt: RetentionStamp): boolean {
  if (typeof deletedAt !== 'string' || deletedAt.length === 0) return true
  return Number.isNaN(Date.parse(deletedAt))
}

/** The instant the entry expires, as an ISO string, or null for a corrupt stamp. */
export function expiryOf(deletedAt: RetentionStamp): string | null {
  if (isCorruptStamp(deletedAt)) return null
  return new Date(Date.parse(deletedAt as string) + TRASH_RETENTION_MS).toISOString()
}

/**
 * Whole days left, rounded up: an entry deleted 29 days and 2 hours ago shows
 * `1`, and one deleted a moment ago shows `30`. A corrupt stamp is `0`.
 */
export function daysLeft(deletedAt: RetentionStamp, now: string): number {
  if (isCorruptStamp(deletedAt)) return 0
  const nowMs = Date.parse(now)
  if (Number.isNaN(nowMs)) return TRASH_RETENTION_DAYS
  const left = Date.parse(deletedAt as string) + TRASH_RETENTION_MS - nowMs
  return Math.max(0, Math.ceil(left / DAY_MS))
}

/** True when the entry is past the window and should be purged. */
export function isExpired(deletedAt: RetentionStamp, now: string): boolean {
  if (isCorruptStamp(deletedAt)) return true
  const nowMs = Date.parse(now)
  if (Number.isNaN(nowMs)) return false // an unmeasurable now proves nothing
  return Date.parse(deletedAt as string) + TRASH_RETENTION_MS <= nowMs
}

/** Newest deletion first (HIS-004 rule 2). Corrupt stamps sort last, never first. */
export function sortByDeletedDesc<T extends RetentionEntry>(entries: readonly T[]): T[] {
  return [...entries].sort((a, b) => {
    const aBad = isCorruptStamp(a.deletedAt)
    const bBad = isCorruptStamp(b.deletedAt)
    if (aBad && bBad) return 0
    if (aBad) return 1
    if (bBad) return -1
    return Date.parse(b.deletedAt as string) - Date.parse(a.deletedAt as string)
  })
}

/** What a purge pass would do, without doing it. */
export interface PurgePlan<T extends RetentionEntry> {
  purge: T[]
  keep: T[]
  /** Bytes the purge would reclaim, from `snapshotBytes` where the caller set it. */
  reclaimedBytes: number
}

/**
 * Split the entries into what a purge pass removes and what it keeps. Idempotent
 * by construction: running it on the kept list purges nothing.
 */
export function planPurge<T extends RetentionEntry>(
  entries: readonly T[],
  now: string,
): PurgePlan<T> {
  const purge: T[] = []
  const keep: T[] = []
  let reclaimedBytes = 0
  for (const entry of entries) {
    if (isExpired(entry.deletedAt, now)) {
      purge.push(entry)
      if (typeof entry.snapshotBytes === 'number' && Number.isFinite(entry.snapshotBytes)) {
        reclaimedBytes += Math.max(0, entry.snapshotBytes)
      }
    } else {
      keep.push(entry)
    }
  }
  return { purge, keep, reclaimedBytes }
}

/** The days-left label a row shows, through the caller's locale formatter. */
export function daysLeftLabel(days: number, format: (n: number) => string): string {
  return format(days)
}
