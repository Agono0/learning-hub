/**
 * Sync status store (spec PGS-350, PGS-351): the browser side that holds the reducer state and the
 * offline queue, so the indicator and the popover read one source and queued changes survive a reload.
 * The rules themselves live in core; this only keeps them and tells subscribers.
 */
import {
  acknowledge,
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

export interface SyncSnapshot {
  indicator: SyncIndicator
  politeness: 'polite' | 'assertive'
  pending: number
  lastSavedAt: number | null
  warning: QueueWarning
  rejected: RejectedChange[]
  /** Changes that would be lost if site data were cleared, or null when none are waiting. */
  unsent: number | null
}

interface Store {
  state: SyncState
  queue: OfflineQueue
}

let store: Store = { state: initialSyncState, queue: emptyQueue }
const listeners = new Set<() => void>()

function persist(): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(store.queue))
  } catch {
    // A full or blocked store keeps the queue in memory; the person still sees the warning.
  }
}

function load(): void {
  if (typeof window === 'undefined') return
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return
    const queue = JSON.parse(raw) as OfflineQueue
    if (Array.isArray(queue.changes) && Array.isArray(queue.rejected)) store.queue = queue
  } catch {
    // Unreadable stored queue starts empty rather than failing the page.
  }
}

load()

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
  }
  persist()
  emit()
  return store.queue.changes[store.queue.changes.length - 1]!.seq
}

export function acknowledgeEdit(seq: number, at = Date.now()): void {
  store = {
    state: reduceSync(store.state, { type: 'ack', at, remaining: store.queue.changes.length - 1 }),
    queue: acknowledge(store.queue, seq),
  }
  persist()
  emit()
}

export function rejectEdit(seq: number, reason: string, at = Date.now()): void {
  store = {
    state: reduceSync(store.state, { type: 'ack', at, remaining: store.queue.changes.length - 1 }),
    queue: reject(store.queue, seq, reason),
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
  }
}

/** Test hook: forget everything held in memory. */
export function resetSyncStore(): void {
  store = { state: initialSyncState, queue: emptyQueue }
  persist()
  emit()
}
