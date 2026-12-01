/**
 * Editing a layout with no connection (DSG-402).
 *
 * Offline edits queue locally in order with a monotonic sequence and a device id, apply
 * optimistically, and sync when the connection returns. A rejected entry stops the queue and opens
 * a per-entry resolution list instead of dropping the entries behind it. The app never says "Saved"
 * while an edit is only queued: the edit bar says "Saved on this device".
 *
 * Pure: the local table (`sync_queue`) and the worker live outside core; this module owns the rules.
 */

export type QueueKind = 'layout-save' | 'layout-delete' | 'page-save' | 'page-delete'

export interface QueueEntry {
  id: string
  deviceId: string
  /** Monotonic per device, starting at 1. */
  seq: number
  kind: QueueKind
  /** Layout or page the entry touches, so a delete can be matched to its queued save. */
  targetId: string
  payload: unknown
  createdAt: number
}

export const OFFLINE_CACHE_LAYOUTS = 20

/** Append an entry with the next sequence number for this device. */
export function enqueue(
  queue: readonly QueueEntry[],
  entry: Omit<QueueEntry, 'seq' | 'createdAt'> & { createdAt?: number },
): QueueEntry[] {
  const seq =
    queue.filter((e) => e.deviceId === entry.deviceId).reduce((max, e) => Math.max(max, e.seq), 0) +
    1
  return [...queue, { ...entry, seq, createdAt: entry.createdAt ?? 0 }]
}

/** The order entries must be sent in: sequence order per device, oldest device first seen. */
export function sendOrder(queue: readonly QueueEntry[]): QueueEntry[] {
  return [...queue].sort((a, b) => a.createdAt - b.createdAt || a.seq - b.seq)
}

export interface SendResult {
  /** Entries that were accepted, in the order they were sent. */
  accepted: QueueEntry[]
  /** The entry that was rejected, if any. Everything after it was not sent (rule 3). */
  rejected: QueueEntry | null
  /** Entries still waiting, in order. */
  pending: QueueEntry[]
}

/**
 * Send the queue in order against a per-entry outcome. The first rejection stops the run: later
 * entries are never sent, so nothing is dropped silently and the user resolves one entry at a time.
 */
export function sendQueue(
  queue: readonly QueueEntry[],
  outcome: (entry: QueueEntry) => 'ok' | 'rejected',
): SendResult {
  const ordered = sendOrder(queue)
  const accepted: QueueEntry[] = []
  for (let index = 0; index < ordered.length; index += 1) {
    const entry = ordered[index]
    if (outcome(entry) === 'rejected') {
      return { accepted, rejected: entry, pending: ordered.slice(index) }
    }
    accepted.push(entry)
  }
  return { accepted, rejected: null, pending: [] }
}

export type SaveState = 'saved' | 'saved-on-device' | 'saving' | 'failed'

/** The edit bar never claims a queued edit is saved on the server (rule 5). */
export function saveState(input: {
  online: boolean
  pending: number
  sending: boolean
  failed: boolean
}): SaveState {
  if (input.failed) return 'failed'
  if (input.sending) return 'saving'
  if (input.pending > 0) return 'saved-on-device'
  return 'saved'
}

export interface CachedWidgetData {
  /** True when the value came from the last snapshot rather than a live fetch. */
  fromCache: boolean
  /** When the snapshot was taken; the widget shows it (rule 4). */
  snapshotAt: number | null
}

/** A widget that cannot fetch offline shows its last snapshot and says how old it is (rule 4). */
export function cachedWidgetData(online: boolean, snapshotAt: number | null): CachedWidgetData {
  return { fromCache: !online && snapshotAt !== null, snapshotAt }
}

/** A queued delete hides the layout at once and stays reversible until it syncs (rule 6). */
export function queuedDelete(
  queue: readonly QueueEntry[],
  targetId: string,
): { hidden: boolean; reversible: boolean } {
  const del = queue.find((e) => e.kind.endsWith('delete') && e.targetId === targetId)
  return { hidden: del !== undefined, reversible: del !== undefined }
}

/** Undo a queued delete by dropping its entry; nothing was sent yet, so nothing to compensate. */
export function undoQueuedDelete(queue: readonly QueueEntry[], targetId: string): QueueEntry[] {
  return queue.filter((e) => !(e.kind.endsWith('delete') && e.targetId === targetId))
}

export interface OfflineCapability {
  marketplaceInstall: boolean
  networkWidgets: boolean
  /** Copy key explaining what is unavailable, shown in the widget or dialog. */
  reasonKey: string | null
}

/** Offline mode disables marketplace install and any widget that needs a network call (rule 7). */
export function offlineCapability(online: boolean): OfflineCapability {
  return online
    ? { marketplaceInstall: true, networkWidgets: true, reasonKey: null }
    : { marketplaceInstall: false, networkWidgets: false, reasonKey: 'offline.unavailable' }
}
