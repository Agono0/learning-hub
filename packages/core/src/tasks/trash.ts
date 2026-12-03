/**
 * Tasks — recently-deleted trash (S3-12): SP's 30-day safety net.
 *
 * Deleting a task moves it to the trash (device-local, NOT synced — the
 * snapshot-sync wholesale merge would resurrect deleted rows on other
 * devices, so deletions stay local like the sync roster identity). Entries
 * auto-expire after `TRASH_TTL_DAYS` and are restorable until then.
 *
 * Pure module over the entry records; the S3-16 handler persists them
 * (JSON side-table / userSettings blob until the lead grants a dedicated
 * table — the shape here is storage-agnostic).
 */
import { z } from 'zod'
import {
  TRASH_RETENTION_DAYS,
  daysLeft as retentionDaysLeft,
  isExpired as retentionIsExpired,
} from '../trash/retention'

/**
 * How long a deleted task stays restorable.
 *
 * Kept as a name because callers import it, but it is no longer a second
 * constant: the window lives in `trash/retention.ts` for every deletable type
 * (HIS-004 rule 1).
 */
export const TRASH_TTL_DAYS = TRASH_RETENTION_DAYS


/**
 * One trash entry: the task snapshot as it was at deletion, plus when it
 * was deleted (TTL anchor) and from where.
 */
export const trashEntrySchema = z.object({
  /** The deleted task's row id (kept so restore can re-insert at the id). */
  taskId: z.number().int().positive(),
  /** The full task snapshot at deletion time. */
  snapshot: z.record(z.string(), z.unknown()),
  /** Human title for the trash list (denormalized from the snapshot). */
  title: z.string().min(1),
  /** Deletion timestamp (TTL anchor, full ISO). */
  deletedAt: z.string().min(1),
  /** Which surface deleted it (undo context). */
  deletedVia: z.enum(['task-row', 'bulk', 'context-menu', 'finish-day']),
  /**
   * The rows as the table held them, captured at deletion. A restore that rebuilds a task from the
   * domain snapshot has to map every field by hand and silently drops whatever the mapping forgot;
   * these rows are the exact thing that was removed, so restoring them puts back what was there.
   * Optional because an entry written before this block existed can still be listed and purged.
   */
  raw: z
    .object({
      task: z.record(z.string(), z.unknown()),
      subtasks: z.array(z.record(z.string(), z.unknown())),
      attachments: z.array(z.record(z.string(), z.unknown())),
      tagIds: z.array(z.number().int().positive()),
    })
    .optional(),
})

/** The parsed {@link trashEntrySchema} shape. */
export type TrashEntry = z.infer<typeof trashEntrySchema>

/** Input for {@link createTrashEntry}. */
export const createTrashEntryInputSchema = trashEntrySchema.omit({ deletedAt: true })

/** Days until an entry expires (from deletion), rounded up; expired entries purge. */
export function daysUntilExpiry(entry: Pick<TrashEntry, 'deletedAt'>, now: string): number {
  return retentionDaysLeft(entry.deletedAt, now)
}

/** True when the entry is past its TTL and should be purged. */
export function isExpired(entry: Pick<TrashEntry, 'deletedAt'>, now: string): boolean {
  return retentionIsExpired(entry.deletedAt, now)
}

/** Create an entry from a deletion event (`now` stamps the TTL anchor). */
export function createTrashEntry(
  input: {
    taskId: number
    snapshot: Record<string, unknown>
    title: string
    deletedVia: TrashEntry['deletedVia']
  },
  now: string,
): TrashEntry {
  return trashEntrySchema.parse({ ...input, deletedAt: now })
}

/**
 * The trash list: newest deletions first, expired entries filtered out
 * (purging happens on the next pass — the view never shows rot).
 */
export function trashList(entries: TrashEntry[], now: string): TrashEntry[] {
  return entries
    .filter((e) => !isExpired(e, now))
    .sort((a, b) => b.deletedAt.localeCompare(a.deletedAt))
}

/**
 * The purge pass: expired entry ids to delete from storage. Pure — the
 * handler applies it on app start / after deletions.
 */
export function purgeExpired(entries: TrashEntry[], now: string): number[] {
  return entries.filter((e) => isExpired(e, now)).map((e) => e.taskId)
}

/** Restore input: the snapshot to hand back to `taskItemSchema.parse`. */
export function restoreFromTrash(entry: TrashEntry): Record<string, unknown> {
  return entry.snapshot
}
