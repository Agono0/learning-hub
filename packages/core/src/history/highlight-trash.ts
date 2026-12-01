/**
 * Highlight trash: the 30 day restore window (spec 18.51 VRS-002 and VRS-008 rule 3).
 *
 * The real deletion model is a permanent sync tombstone, so the trash is a separate table that
 * holds the whole row. Restore re-inserts the row and removes the tombstone first (otherwise the
 * next merge deletes it again). Purging removes trash rows only, never tombstones.
 *
 * Pure functions on plain data; the db layer does the inserts and deletes.
 */

export const TRASH_DAYS = 30
/** Resolved conflicts keep both sides this long (VRS-005). */
export const CONFLICT_KEEP_DAYS = 14

const DAY_MS = 86_400_000

export interface TrashEntry {
  id: number
  /** The deleted row as JSON. */
  rowJson: string
  deletedAt: string
  expiresAt: string
}

/** When a row deleted at `deletedAt` expires: 30 days later. */
export function trashExpiry(deletedAt: Date): string {
  return new Date(deletedAt.getTime() + TRASH_DAYS * DAY_MS).toISOString()
}

/** A trash row can be restored until its expiry (day 29 yes, day 31 no). */
export function canRestore(entry: Pick<TrashEntry, 'expiresAt'>, now: Date): boolean {
  return now.getTime() < Date.parse(entry.expiresAt)
}

/** The ids of rows the purge job removes. */
export function expiredIds(
  entries: readonly Pick<TrashEntry, 'id' | 'expiresAt'>[],
  now: Date,
): number[] {
  return entries.filter((e) => !(now.getTime() < Date.parse(e.expiresAt))).map((e) => e.id)
}

/** The sync tombstone record key of a highlight (the natural key sync uses for the table). */
export function highlightTombstoneKey(sourceId: number, text: string): string {
  return `src:${sourceId}:txt:${text}`
}

/** Why a restore cannot go ahead. */
export type RestoreRefusal = 'not-found' | 'expired' | 'source-gone' | 'duplicate'

/**
 * Decide whether a restore may go ahead. `sourceExists` and `duplicateExists` come from the db:
 * the highlight needs its source, and a highlight with the same source and text must not already
 * exist (the natural key is unique).
 */
export function decideRestore(args: {
  entry: Pick<TrashEntry, 'expiresAt'> | null
  now: Date
  sourceExists: boolean
  duplicateExists: boolean
}): { ok: true } | { ok: false; reason: RestoreRefusal } {
  if (!args.entry) return { ok: false, reason: 'not-found' }
  if (!canRestore(args.entry, args.now)) return { ok: false, reason: 'expired' }
  if (!args.sourceExists) return { ok: false, reason: 'source-gone' }
  if (args.duplicateExists) return { ok: false, reason: 'duplicate' }
  return { ok: true }
}
