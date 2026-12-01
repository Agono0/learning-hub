/**
 * The first sync of a large library (spec 26, LSYN-062).
 *
 * Two devices that have been used for a year each meet for the first time. The
 * point of this module is that the user can use the app seconds after the pair
 * is made: metadata moves newest first, so the recent library is there, and the
 * older history follows behind it.
 *
 * Three rules are load-bearing:
 *
 * 1. Newest first (rule 1). The order is by `updatedAt` descending with the id
 *    as a stable tiebreak, so two runs of the same plan are identical.
 * 2. Progress is counted in items, not bytes (rule 2), because the user is
 *    waiting for their notes, not for a transfer.
 * 3. A paused first sync resumes as a first sync and stays newest-first
 *    (rule 3), so resuming cannot quietly reorder the remaining work.
 *
 * Planning is pure: it reads a list of item metadata and returns chunks. It
 * never touches the store, so a read never waits on the transfer (rule 4).
 */

/** How many items one chunk carries. A proposal; the transport owns the bytes. */
export const FIRST_SYNC_PAGE_SIZE = 200

export interface SyncItemMeta {
  id: string
  /** Last modified time in milliseconds. */
  updatedAt: number
}

/** Newest first, with a stable tiebreak so a plan can be replayed exactly. */
export function firstSyncOrder(items: readonly SyncItemMeta[]): SyncItemMeta[] {
  return [...items].sort((a, b) => {
    if (b.updatedAt !== a.updatedAt) return b.updatedAt - a.updatedAt
    return a.id < b.id ? -1 : a.id > b.id ? 1 : 0
  })
}

/** The chunks to send, newest first (rule 1). */
export function planFirstSyncChunks(
  items: readonly SyncItemMeta[],
  opts: { pageSize?: number } = {},
): SyncItemMeta[][] {
  const pageSize = Math.max(1, Math.floor(opts.pageSize ?? FIRST_SYNC_PAGE_SIZE))
  const ordered = firstSyncOrder(items)
  const chunks: SyncItemMeta[][] = []
  for (let i = 0; i < ordered.length; i += pageSize) {
    chunks.push(ordered.slice(i, i + pageSize))
  }
  return chunks
}

/**
 * The chunks still to send after a pause. The plan is kept whole and the
 * finished count is applied to it, so a resumed first sync is the same
 * newest-first run rather than a new ordering (rule 3).
 */
export function resumeFirstSyncChunks(
  plan: readonly SyncItemMeta[][],
  completedChunks: number,
): SyncItemMeta[][] {
  const done = Math.max(0, Math.min(plan.length, Math.floor(completedChunks)))
  return plan.slice(done).map((chunk) => [...chunk])
}

export interface FirstSyncProgress {
  /** Always first-sync here, so the indicator says which mode is running (rule 2). */
  mode: 'first-sync'
  movedItems: number
  totalItems: number
  /** 0 to 100, floored, so it never shows 100 before the last item lands. */
  percent: number
  done: boolean
}

/**
 * Progress in items, never bytes (rule 2). A library with nothing to send is
 * complete rather than 0 percent.
 */
export function firstSyncProgress(opts: {
  totalItems: number
  movedItems: number
}): FirstSyncProgress {
  const totalItems = Math.max(0, Math.floor(opts.totalItems))
  const movedItems = Math.max(0, Math.min(totalItems, Math.floor(opts.movedItems)))
  const done = totalItems === 0 || movedItems === totalItems
  const percent = totalItems === 0 ? 100 : Math.min(99, Math.floor((movedItems / totalItems) * 100))
  return {
    mode: 'first-sync',
    movedItems,
    totalItems,
    percent: done ? 100 : percent,
    done,
  }
}
