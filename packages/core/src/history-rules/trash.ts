/**
 * Learning HUB: trash rules (HIS-002 to HIS-005, HIS-013). One retention
 * constant for every type, a restore that never lands somewhere silently,
 * position restore for ordered lists, and an empty-trash plan that counts
 * before it deletes.
 */

export const TRASH_RETENTION_DAYS = 30
export const TRASH_RETENTION_MS = TRASH_RETENTION_DAYS * 24 * 60 * 60 * 1000
export const PURGE_BATCH = 100
export const MAX_CLOCK_SKEW_MS = 5 * 60 * 1000

export interface TrashEntry {
  id: string
  type: string
  /** UTC epoch ms, or null/NaN when the timestamp is missing or corrupt. */
  deletedAt: number | null
  bytes: number
  /** Attachment ids this entry refers to. */
  attachmentIds?: readonly string[]
}

/** A corrupt or missing timestamp fails closed: the entry counts as expired. */
export function isExpired(deletedAt: number | null, nowMs: number): boolean {
  if (deletedAt === null || !Number.isFinite(deletedAt)) return true
  return nowMs - deletedAt >= TRASH_RETENTION_MS
}

/** Whole days left, never negative. Corrupt timestamps show zero. */
export function daysLeft(deletedAt: number | null, nowMs: number): number {
  if (deletedAt === null || !Number.isFinite(deletedAt)) return 0
  return Math.max(0, Math.ceil((deletedAt + TRASH_RETENTION_MS - nowMs) / (24 * 60 * 60 * 1000)))
}

/** Newest deletion first. Entries with a bad timestamp sort last. */
export function sortTrash<T extends { deletedAt: number | null }>(entries: readonly T[]): T[] {
  const t = (e: T) =>
    e.deletedAt !== null && Number.isFinite(e.deletedAt) ? e.deletedAt : -Infinity
  return [...entries].sort((a, b) => t(b) - t(a))
}

export interface PurgePass {
  purge: string[]
  /** Reclaimable bytes. Reported to the activity log. */
  bytes: number
}

/** Idempotent: running it twice on the same list purges nothing the second time. */
export function purgePass(entries: readonly TrashEntry[], nowMs: number): PurgePass {
  const gone = entries.filter((e) => isExpired(e.deletedAt, nowMs))
  return { purge: gone.map((e) => e.id), bytes: gone.reduce((n, e) => n + Math.max(0, e.bytes), 0) }
}

/**
 * A tombstone from a device whose clock is more than 5 minutes off is stamped
 * with the time it was received, and the substitution is logged.
 */
export function stampTombstone(
  declaredAt: number,
  receivedAt: number,
): { at: number; substituted: boolean; skewMs: number } {
  const skew = Math.abs(declaredAt - receivedAt)
  return Number.isFinite(declaredAt) && skew <= MAX_CLOCK_SKEW_MS
    ? { at: declaredAt, substituted: false, skewMs: skew }
    : { at: receivedAt, substituted: true, skewMs: Number.isFinite(skew) ? skew : 0 }
}

export interface DeleteVsEdit {
  tombstoneAt: number
  /** The later restore marker, if any. */
  restoredAt?: number
  editAt: number | null
}

export type DeleteVsEditResult =
  | { outcome: 'stays-deleted'; keepEditInConflictLog: boolean }
  | { outcome: 'restored-with-edit' }
  | { outcome: 'restored' }

/**
 * The later of tombstone and restore marker is the current intent. An edit
 * newer than the tombstone restores the row with the edit. A newer tombstone
 * keeps the row deleted and keeps the discarded edit in the conflict log.
 * A restore never clears the tombstone.
 */
export function resolveDeleteVsEdit(s: DeleteVsEdit): DeleteVsEditResult {
  const intentAt = Math.max(s.tombstoneAt, s.restoredAt ?? -Infinity)
  const deleted = (s.restoredAt ?? -Infinity) < s.tombstoneAt
  if (s.editAt !== null && s.editAt > intentAt) return { outcome: 'restored-with-edit' }
  if (deleted) return { outcome: 'stays-deleted', keepEditInConflictLog: s.editAt !== null }
  return { outcome: 'restored' }
}

export type ParentState = 'live' | 'in-trash' | 'purged'

export type RestoreKind = 'page' | 'block' | 'row' | 'card' | 'attachment'

export type RestorePlan =
  | { mode: 'direct' }
  | { mode: 'choose'; actions: ['restore-chain', 'restore-to-destination'] }
  | {
      mode: 'fallback'
      destination: 'workspace-root' | 'restored-blocks-page' | 'own-table' | 'unsorted'
      announced: true
    }

/** The fallback is always named before the restore and never happens silently. */
export function planRestore(kind: RestoreKind, parent: ParentState): RestorePlan {
  if (parent === 'live') return { mode: 'direct' }
  if (parent === 'in-trash')
    return { mode: 'choose', actions: ['restore-chain', 'restore-to-destination'] }
  const destination =
    kind === 'page'
      ? 'workspace-root'
      : kind === 'block'
        ? 'restored-blocks-page'
        : kind === 'row'
          ? 'own-table'
          : 'unsorted'
  return { mode: 'fallback', destination, announced: true }
}

/** Ancestors restore in order, each marked restored, and the count is reported. */
export function restoreChain(chainRootFirst: readonly string[]): {
  order: string[]
  count: number
} {
  return { order: [...chainRootFirst], count: chainRootFirst.length }
}

/** A destination the person cannot write to is refused and left out of the picker. */
export function pickerDestinations<T extends { canWrite: boolean }>(all: readonly T[]): T[] {
  return all.filter((d) => d.canWrite)
}

export type PositionRestore =
  | { kind: 'index'; index: number; note: null }
  | { kind: 'fraction'; order: number; note: null }
  | { kind: 'end'; note: 'added-at-the-end'; reason: 'parent-missing' | 'position-unknown' }

/** Index lists: the stored index, clamped, and an occupant is pushed down by inserting before it. */
export function restoreIndex(
  storedIndex: number | null,
  siblingCount: number,
  parentExists: boolean,
): PositionRestore {
  if (!parentExists) return { kind: 'end', note: 'added-at-the-end', reason: 'parent-missing' }
  if (storedIndex === null || !Number.isInteger(storedIndex) || storedIndex < 0) {
    return { kind: 'end', note: 'added-at-the-end', reason: 'position-unknown' }
  }
  return { kind: 'index', index: Math.min(storedIndex, siblingCount), note: null }
}

/** Fractional order lists store the neighbor pair and restore between the current neighbors. */
export function restoreBetween(before: number | null, after: number | null): number {
  if (before === null && after === null) return 1
  if (before === null) return after! - 1
  if (after === null) return before + 1
  return (before + after) / 2
}

export interface EmptyPlan {
  confirmCount: number
  perType: Record<string, number>
  totalBytes: number
  batches: string[][]
  undoable: false
}

/** The confirmation asks for the entry count, lists counts per type and sizes, and says it cannot be undone. */
export function planEmpty(entries: readonly TrashEntry[]): EmptyPlan {
  const perType: Record<string, number> = {}
  for (const e of entries) perType[e.type] = (perType[e.type] ?? 0) + 1
  const batches: string[][] = []
  for (let i = 0; i < entries.length; i += PURGE_BATCH)
    batches.push(entries.slice(i, i + PURGE_BATCH).map((e) => e.id))
  return {
    confirmCount: entries.length,
    perType,
    totalBytes: entries.reduce((n, e) => n + Math.max(0, e.bytes), 0),
    batches,
    undoable: false,
  }
}

export function confirmEmpty(typed: string, count: number): boolean {
  return /^\d+$/.test(typed.trim()) && Number(typed.trim()) === count
}

/**
 * Attachments referenced only by purged entries are deleted from storage. One
 * still referenced by a live page stays, because the reference count decides.
 */
export function reclaimableAttachments(
  purged: readonly TrashEntry[],
  liveRefs: ReadonlyMap<string, number>,
): string[] {
  const ids = new Set(purged.flatMap((e) => e.attachmentIds ?? []))
  return [...ids].filter((id) => (liveRefs.get(id) ?? 0) === 0).sort()
}

/** Cancelling between batches keeps what was already purged. */
export function cancelAfter(
  batches: readonly string[][],
  completedBatches: number,
): { purged: string[]; remaining: string[] } {
  const done = batches.slice(0, Math.max(0, completedBatches)).flat()
  const rest = batches.slice(Math.max(0, completedBatches)).flat()
  return { purged: done, remaining: rest }
}
