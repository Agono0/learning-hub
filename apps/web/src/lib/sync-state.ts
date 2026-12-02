/**
 * Sync status store (spec PGS-350, PGS-351): the browser side that holds the reducer state and the
 * offline queue, so the indicator and the popover read one source and queued changes survive a reload.
 * The rules themselves live in core; this only keeps them and tells subscribers.
 */
import {
  acknowledge,
  readStoredQueue,
  writeStoredQueue,
  clearDataWarning,
  emptyQueue,
  enqueue,
  pendingCount,
  queueWarning,
  reject,
  type OfflineQueue,
  type QueueWarning,
  type RejectedChange,
} from '@learning-hub/core/pages/offline-queue'
import {
  announcePoliteness,
  indicatorFor,
  initialSyncState,
  reduceSync,
  type SyncIndicator,
  type SyncState,
} from '@learning-hub/core/pages/sync-status'

const STORAGE_KEY = 'lh.sync.store'
/** Where an unreadable payload is kept. Never overwritten, so the first loss is the one preserved. */
const QUARANTINE_KEY = 'lh.sync.store.quarantine'

export interface SyncSnapshot {
  indicator: SyncIndicator
  politeness: 'polite' | 'assertive'
  pending: number
  lastSavedAt: number | null
  warning: QueueWarning
  rejected: RejectedChange[]
  /** Changes that would be lost if site data were cleared, or null when none are waiting. */
  unsent: number | null
  /**
   * A stored queue that could not be read, kept aside rather than replaced. The notice it drives
   * says the queued work could not be read, never that nothing is queued.
   */
  unreadable: { at: number; reason: string } | null
}

interface Store {
  state: SyncState
  queue: OfflineQueue
  unreadable: { at: number; reason: string } | null
}

let store: Store = { state: initialSyncState, queue: emptyQueue, unreadable: null }
const listeners = new Set<() => void>()

function persist(): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(writeStoredQueue(store.queue)))
  } catch {
    // A full or blocked store keeps the queue in memory; the person still sees the warning.
  }
}

/**
 * Read the stored queue. A payload this build cannot read is quarantined, not replaced: the raw text
 * is written under its own key (first one wins, so an earlier loss is not overwritten) and the
 * snapshot carries a notice. Replacing it with an empty queue would say "nothing is queued" about
 * work that exists.
 */
export function adoptStored(raw: string | null, at = Date.now()): void {
  const read = readStoredQueue(raw)
  if (read.ok) {
    store.queue = read.queue
    emit()
    return
  }
  try {
    if (typeof window !== 'undefined' && window.localStorage.getItem(QUARANTINE_KEY) === null)
      window.localStorage.setItem(QUARANTINE_KEY, read.raw)
  } catch {
    // A blocked store cannot hold the copy; the notice below still tells the person what happened.
  }
  store.unreadable = { at, reason: read.reason }
  emit()
}

function load(): void {
  if (typeof window === 'undefined') return
  adoptStored(window.localStorage.getItem(STORAGE_KEY))
}

load()

/**
 * Another tab's write is adopted rather than left for this tab's next save to overwrite (PGS-1222,
 * shared by tabs). An unreadable payload arriving this way is quarantined exactly as it is at load,
 * so a corruption seen by one tab cannot be turned into an empty queue by another tab's save.
 */
if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
  window.addEventListener('storage', (event: StorageEvent) => {
    if (event.key !== null && event.key !== STORAGE_KEY) return
    adoptStored(event.newValue ?? null)
  })
}

function emit(): void {
  for (const listener of listeners) listener()
}

export function subscribeSync(listener: () => void): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

/** A change the person made; returns its queue number for the acknowledgement. */
export function queueEdit(pageId: string, body: string, at = Date.now()): number {
  store = {
    state: reduceSync(store.state, { type: 'edit', at }),
    queue: enqueue(store.queue, pageId, body),
    unreadable: store.unreadable,
  }
  persist()
  emit()
  return store.queue.changes[store.queue.changes.length - 1]!.seq
}

export function acknowledgeEdit(seq: number, at = Date.now()): void {
  store = {
    state: reduceSync(store.state, { type: 'ack', at, remaining: store.queue.changes.length - 1 }),
    queue: acknowledge(store.queue, seq),
    unreadable: store.unreadable,
  }
  persist()
  emit()
}

export function rejectEdit(seq: number, reason: string, at = Date.now()): void {
  store = {
    state: reduceSync(store.state, { type: 'ack', at, remaining: store.queue.changes.length - 1 }),
    queue: reject(store.queue, seq, reason),
    unreadable: store.unreadable,
  }
  persist()
  emit()
}

export function saveFailed(at = Date.now()): void {
  store = { ...store, state: reduceSync(store.state, { type: 'save-failed', at }) }
  emit()
}

export function networkCheck(ok: boolean, at = Date.now()): void {
  store = { ...store, state: reduceSync(store.state, { type: 'network-check', at, ok }) }
  emit()
}

export function raiseConflict(): void {
  store = { ...store, state: reduceSync(store.state, { type: 'conflict' }) }
  emit()
}

export function resolveConflict(): void {
  store = { ...store, state: reduceSync(store.state, { type: 'conflict-resolved' }) }
  emit()
}

export function retryNow(at = Date.now()): void {
  store = { ...store, state: reduceSync(store.state, { type: 'retry', at }) }
  emit()
}

export function dismissRejected(): void {
  store = { ...store, queue: { ...store.queue, rejected: [] } }
  persist()
  emit()
}

export function syncSnapshot(now = Date.now()): SyncSnapshot {
  const indicator = indicatorFor(store.state, now)
  return {
    indicator,
    politeness: announcePoliteness(indicator),
    pending: pendingCount(store.queue),
    lastSavedAt: store.state.lastSavedAt,
    warning: queueWarning(store.queue),
    rejected: store.queue.rejected,
    unsent: clearDataWarning(store.queue)?.unsent ?? null,
    unreadable: store.unreadable,
  }
}

/** Test hook: forget everything held in memory. */
export function resetSyncStore(): void {
  store = { state: initialSyncState, queue: emptyQueue, unreadable: null }
  persist()
  emit()
}
