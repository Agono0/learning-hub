/**
 * The browser side of the collaboration offline queue (COL-014). Core owns the rules; this file
 * gives it the IndexedDB store the spec asks for and the one read the header chip needs. Nothing
 * here decides what replays: `CollabOfflineQueue` does, and the editor calls it.
 */
import {
  CollabOfflineQueue,
  type QueueStore,
  type QueuedOp,
  type ReadOnlyReason,
} from '@learning-hub/core/collaborative'
import { noteDeviceStorageFailure } from '@/lib/device-storage'

const DB_NAME = 'collab_queue'
const DB_VERSION = 1
const STORE = 'ops'

export interface QueueFacts {
  queued: number
  bytes: number
  staleHeld: number
  dropped: number
  readOnly: ReadOnlyReason | null
}

function openDb(): Promise<IDBDatabase> | null {
  if (typeof indexedDB === 'undefined') return null
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION)
    req.onupgradeneeded = () => {
      const db = req.result
      if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE)
    }
    req.onsuccess = () => resolve(req.result)
    // A refused open is a refused store: the queue cannot be saved, so the notice has to say so.
    // The rejection still reaches the caller unchanged; this only makes the failure visible.
    req.onblocked = () =>
      noteDeviceStorageFailure(DB_NAME, 'write', new Error('indexedDB open blocked'))
    req.onerror = () => {
      noteDeviceStorageFailure(DB_NAME, 'write', req.error)
      reject(req.error ?? new Error('indexedDB open failed'))
    }
  })
}

/** One object store, one entry per page: the whole queue is replaced on save, as core asks. */
export class IndexedDbQueueStore<P = unknown> implements QueueStore<P> {
  private constructor(private readonly db: IDBDatabase) {}

  static async open<P = unknown>(): Promise<IndexedDbQueueStore<P> | null> {
    const pending = openDb()
    if (!pending) return null
    return new IndexedDbQueueStore<P>(await pending)
  }

  load(pageId: string): Promise<QueuedOp<P>[]> {
    return new Promise((resolve, reject) => {
      const tx = this.db.transaction(STORE, 'readonly')
      const req = tx.objectStore(STORE).get(pageId)
      req.onsuccess = () => resolve((req.result as QueuedOp<P>[] | undefined) ?? [])
      req.onerror = () => reject(req.error ?? new Error('queue read failed'))
    })
  }

  save(pageId: string, ops: readonly QueuedOp<P>[]): Promise<void> {
    return new Promise((resolve, reject) => {
      const tx = this.db.transaction(STORE, 'readwrite')
      tx.objectStore(STORE).put(
        ops.map((o) => ({ ...o })),
        pageId,
      )
      tx.oncomplete = () => resolve()
      tx.onerror = () => reject(tx.error ?? new Error('queue write failed'))
    })
  }

  close(): void {
    this.db.close()
  }
}

/** A queue bound to this page and this browser's storage, or null when IndexedDB is unavailable. */
export async function openCollabQueue<P = unknown>(
  pageId: string,
): Promise<{ queue: CollabOfflineQueue<P>; close: () => void } | null> {
  const store = await IndexedDbQueueStore.open<P>()
  if (!store) return null
  const queue = new CollabOfflineQueue<P>(pageId, store)
  await queue.load()
  return { queue, close: () => store.close() }
}

/** What the header chip needs, or null when there is no storage to read. */
export async function loadQueueFacts(pageId: string, now = Date.now()): Promise<QueueFacts | null> {
  const opened = await openCollabQueue(pageId)
  if (!opened) return null
  try {
    const { queue } = opened
    const { stale } = queue.partition(now)
    return {
      queued: queue.length,
      bytes: queue.bytes,
      staleHeld: stale?.ops.length ?? 0,
      dropped: queue.dropped,
      readOnly: queue.readOnlyReason(),
    }
  } finally {
    opened.close()
  }
}
