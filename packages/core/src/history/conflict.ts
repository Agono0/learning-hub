/**
 * Conflict history (VRS-005). A resolved sync conflict keeps both sides for 14
 * days so a person can restore either one. Pure: the caller passes the clock and
 * does the writes; nothing here touches storage.
 */

/** How long a resolved conflict keeps both sides (spec rule 3, 14 days). */
export const CONFLICT_KEEP_DAYS = 14
const DAY_MS = 86_400_000

export type ConflictSide = 'local' | 'remote'

export interface ResolvedConflict<T> {
  id: string
  /** Natural key of the record that conflicted, for example `table:row`. */
  recordKey: string
  /** Epoch milliseconds when the merge resolved the conflict. */
  resolvedAt: number
  local: T
  remote: T
  /** The side the merge kept as the live record. */
  winner: ConflictSide
}

/** Build a resolved-conflict record that keeps both sides. */
export function keepResolvedConflict<T>(input: {
  id: string
  recordKey: string
  resolvedAt: number
  local: T
  remote: T
  winner: ConflictSide
}): ResolvedConflict<T> {
  return { ...input }
}

/** The moment a conflict's both sides stop being kept. */
export function conflictExpiresAt<T>(conflict: ResolvedConflict<T>): number {
  return conflict.resolvedAt + CONFLICT_KEEP_DAYS * DAY_MS
}

/**
 * A conflict is kept until its 14 days are over; at the expiry instant it is
 * purged. The test is written as "not yet expired" so that a clock value that is
 * not a number (NaN) keeps the conflict instead of purging it.
 */
export function isConflictKept<T>(conflict: ResolvedConflict<T>, now: number): boolean {
  return !(now >= conflictExpiresAt(conflict))
}

/** Kept conflicts, newest first (spec rule 1, "listed"). */
export function listResolvedConflicts<T>(
  conflicts: readonly ResolvedConflict<T>[],
  now: number,
): ResolvedConflict<T>[] {
  return conflicts
    .filter((c) => isConflictKept(c, now))
    .sort((a, b) => b.resolvedAt - a.resolvedAt || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0))
}

/** Number of conflicts still kept (spec rule 5, the count). */
export function conflictCount<T>(conflicts: readonly ResolvedConflict<T>[], now: number): number {
  return conflicts.filter((c) => isConflictKept(c, now)).length
}

/** Split into kept and expired. The caller deletes only `purged` (spec rule 3). */
export function purgeExpiredConflicts<T>(
  conflicts: readonly ResolvedConflict<T>[],
  now: number,
): { kept: ResolvedConflict<T>[]; purged: ResolvedConflict<T>[] } {
  const kept: ResolvedConflict<T>[] = []
  const purged: ResolvedConflict<T>[] = []
  for (const c of conflicts) (isConflictKept(c, now) ? kept : purged).push(c)
  return { kept, purged }
}

export type RestoreConflictResult<T> =
  { ok: true; value: T } | { ok: false; reason: 'not_found' | 'expired' }

/** Restore either side of a kept conflict (spec rule 2). An expired conflict cannot be restored. */
export function restoreConflictSide<T>(
  conflicts: readonly ResolvedConflict<T>[],
  id: string,
  side: ConflictSide,
  now: number,
): RestoreConflictResult<T> {
  const found = conflicts.find((c) => c.id === id)
  if (!found) return { ok: false, reason: 'not_found' }
  if (!isConflictKept(found, now)) return { ok: false, reason: 'expired' }
  return { ok: true, value: side === 'local' ? found.local : found.remote }
}
