/**
 * The capture outbox in IndexedDB (spec 17.06 CAP-004, rule 1: the queue is a local database).
 *
 * One object store, `outbox`, keyed by `clientId`, with an index on `queuedAt` (list order) and on
 * `state` (counts and the drain). A put or a delete is one transaction on one row, so a crash in
 * the middle of a drain cannot lose the rest of the queue the way a rewrite of one big JSON string
 * could. The old `lh.capture.outbox.v1` localStorage value is moved in on the first read and then
 * deleted; it is deleted only after the IndexedDB transaction that holds its rows has completed.
 *
 * Nothing here throws into a render. An open the browser refuses is recorded in the device storage
 * failure record (the notice the shell mounts reads it) and the backend falls back to localStorage,
 * which is also the only backend when there is no IndexedDB at all.
 */
import type { OutboxItem } from '@learning-hub/core/capture'
import {
  noteDeviceStorageFailure,
  readDeviceStorage,
  writeDeviceStorage,
} from '@/lib/device-storage'

export const OUTBOX_DB_NAME = 'lh-capture-outbox'
export const OUTBOX_DB_VERSION = 3
export const OUTBOX_STORE = 'outbox'
/** The share handoff payload bodies live beside the outbox (CAP-10, SHR-003); version 2 added it. */
export const SHARE_HANDOFF_STORE = 'share_handoff'
/**
 * Held rows (CAP-1): a capture the device refused to store, kept where a reload can still find it.
 * Version 3 added it, so a held capture survives the page it was made on.
 */
export const HELD_STORE = 'held'
/** The localStorage key the outbox lived under before IndexedDB. Deleted once its rows move. */
export const LEGACY_OUTBOX_KEY = 'lh.capture.outbox.v1'
/** The failure key the shell notice reads for this store. */
export const OUTBOX_FAILURE_KEY = 'capture_outbox'

/** An outbox row as stored: the core shape plus the reason a failed send left behind. */
export type StoredOutboxItem = OutboxItem & { lastReason?: string | null }

/** What a store needs from a place that keeps rows, one row at a time. */
export interface OutboxRowBackend {
  list(): Promise<StoredOutboxItem[]>
  /** Resolves true only when the row is stored. Never rejects. */
  put(item: StoredOutboxItem): Promise<boolean>
  remove(clientId: string): Promise<void>
  /**
   * The held rows this device kept from an earlier page (CAP-1). A backend that cannot keep them
   * leaves these out, and the store holds in memory for the life of the page, which is what the
   * localStorage fallback can honestly offer: the row was refused because that storage is full.
   */
  listHeld?(): Promise<StoredHeldRow[]>
  putHeld?(row: StoredHeldRow): Promise<void>
  removeHeld?(clientId: string): Promise<void>
}

/**
 * A held row as the device keeps it: the page's `HeldCapture` (capture-outbox-store) plus the key
 * it is stored under. Structurally the page's shape, so nothing is converted on the way in or out.
 */
export interface StoredHeldRow {
  clientId: string
  item: OutboxItem
  state: 'blocked_storage'
  textKept: true
  neededBytes: number
  availableBytes: number
  freedBytes: number
}

function isRow(value: unknown): value is StoredOutboxItem {
  const row = value as StoredOutboxItem | null
  return typeof row?.clientId === 'string' && typeof row?.path === 'string'
}

/** Rows in the legacy localStorage value. A broken or foreign value gives none and never throws. */
export function readLegacyOutbox(): StoredOutboxItem[] {
  if (typeof window === 'undefined') return []
  try {
    const parsed: unknown = JSON.parse(readDeviceStorage(LEGACY_OUTBOX_KEY) ?? '[]')
    return Array.isArray(parsed) ? parsed.filter(isRow) : []
  } catch {
    return []
  }
}

function dropLegacyOutbox(): void {
  try {
    window.localStorage.removeItem(LEGACY_OUTBOX_KEY)
  } catch {
    // A blocked removal leaves the old value; the rows are already in IndexedDB and are not moved twice.
  }
}

function byQueuedAt(a: StoredOutboxItem, b: StoredOutboxItem): number {
  return a.queuedAt - b.queuedAt
}

/** The localStorage backend: the no-IndexedDB fallback, the same whole-array shape as before. */
export function createLocalStorageRowBackend(key = LEGACY_OUTBOX_KEY): OutboxRowBackend {
  const read = (): StoredOutboxItem[] => {
    if (typeof window === 'undefined') return []
    try {
      const parsed: unknown = JSON.parse(readDeviceStorage(key) ?? '[]')
      return Array.isArray(parsed) ? parsed.filter(isRow) : []
    } catch {
      return []
    }
  }
  return {
    async list() {
      return read().sort(byQueuedAt)
    },
    async put(item) {
      const rest = read().filter((i) => i.clientId !== item.clientId)
      return writeDeviceStorage(key, JSON.stringify([...rest, item]))
    },
    async remove(clientId) {
      writeDeviceStorage(key, JSON.stringify(read().filter((i) => i.clientId !== clientId)))
    },
  }
}

export function requestResult<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error ?? new Error('IndexedDB request failed'))
  })
}

export function transactionDone(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error ?? new Error('IndexedDB transaction failed'))
    tx.onabort = () => reject(tx.error ?? new Error('IndexedDB transaction aborted'))
  })
}

export function openOutboxDb(factory: IDBFactory): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = factory.open(OUTBOX_DB_NAME, OUTBOX_DB_VERSION)
    request.onupgradeneeded = () => {
      const db = request.result
      if (!db.objectStoreNames.contains(OUTBOX_STORE)) {
        const store = db.createObjectStore(OUTBOX_STORE, { keyPath: 'clientId' })
        store.createIndex('queuedAt', 'queuedAt')
        store.createIndex('state', 'state')
      }
      if (!db.objectStoreNames.contains(SHARE_HANDOFF_STORE)) {
        db.createObjectStore(SHARE_HANDOFF_STORE, { keyPath: 'id' })
      }
      if (!db.objectStoreNames.contains(HELD_STORE)) {
        db.createObjectStore(HELD_STORE, { keyPath: 'clientId' })
      }
    }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error ?? new Error('IndexedDB open failed'))
    request.onblocked = () => reject(new Error('IndexedDB open blocked'))
  })
}

/** The IndexedDB in this page, or null when there is none (SSR, an old browser, a locked profile). */
export function currentFactory(): IDBFactory | null {
  const factory = (globalThis as { indexedDB?: IDBFactory }).indexedDB
  return factory && typeof factory.open === 'function' ? factory : null
}

/** All rows through the `queuedAt` index, oldest first. */
async function idbList(db: IDBDatabase): Promise<StoredOutboxItem[]> {
  const tx = db.transaction(OUTBOX_STORE, 'readonly')
  const rows = await requestResult(
    tx.objectStore(OUTBOX_STORE).index('queuedAt').getAll() as IDBRequest<StoredOutboxItem[]>,
  )
  return rows.filter(isRow)
}

/**
 * Moves the legacy rows into IndexedDB, then deletes the legacy key. A row already in IndexedDB
 * wins over its legacy twin, so a second tab that migrated first is not overwritten. The key is
 * deleted only after the transaction completed; if it did not, the key stays and the next read
 * tries again.
 */
async function migrateLegacy(db: IDBDatabase): Promise<void> {
  if (typeof window === 'undefined') return
  if (readDeviceStorage(LEGACY_OUTBOX_KEY) === null) return
  const legacy = readLegacyOutbox()
  if (legacy.length > 0) {
    const read = db.transaction(OUTBOX_STORE, 'readonly')
    const have = new Set(
      (await requestResult(read.objectStore(OUTBOX_STORE).getAllKeys())).map(String),
    )
    const missing = legacy.filter((row) => !have.has(row.clientId))
    if (missing.length > 0) {
      const tx = db.transaction(OUTBOX_STORE, 'readwrite')
      for (const row of missing) tx.objectStore(OUTBOX_STORE).put(row)
      await transactionDone(tx)
    }
  }
  dropLegacyOutbox()
}

/**
 * The outbox rows backend. IndexedDB when the page has it, localStorage when it does not or when
 * the open was refused (the refusal is recorded first, so the notice still says what happened).
 * The choice is made on first use, not at import, so a page without IndexedDB at load and a test
 * that installs one later both get the right backend.
 */
export function createIdbRowBackend(
  options: { factory?: () => IDBFactory | null } = {},
): OutboxRowBackend {
  const getFactory = options.factory ?? currentFactory
  const fallback = createLocalStorageRowBackend()
  let ready: Promise<IDBDatabase | null> | null = null

  function open(): Promise<IDBDatabase | null> {
    if (ready) return ready
    const factory = getFactory()
    if (!factory) return Promise.resolve(null)
    ready = (async () => {
      try {
        const db = await openOutboxDb(factory)
        db.onversionchange = () => {
          db.close()
          ready = null
        }
        await migrateLegacy(db)
        return db
      } catch (error) {
        noteDeviceStorageFailure(OUTBOX_FAILURE_KEY, 'write', error)
        return null
      }
    })()
    // A failed open is retried on the next call only if it came back null from a missing factory;
    // a refused open stays refused for this page so one failure is recorded once.
    return ready
  }

  return {
    async list() {
      const db = await open()
      if (!db) return fallback.list()
      try {
        return await idbList(db)
      } catch (error) {
        noteDeviceStorageFailure(OUTBOX_FAILURE_KEY, 'read', error)
        return []
      }
    },
    async put(item) {
      const db = await open()
      if (!db) return fallback.put(item)
      try {
        const tx = db.transaction(OUTBOX_STORE, 'readwrite')
        tx.objectStore(OUTBOX_STORE).put(item)
        await transactionDone(tx)
        return true
      } catch (error) {
        noteDeviceStorageFailure(OUTBOX_FAILURE_KEY, 'write', error)
        return false
      }
    },
    async remove(clientId) {
      const db = await open()
      if (!db) return fallback.remove(clientId)
      try {
        const tx = db.transaction(OUTBOX_STORE, 'readwrite')
        tx.objectStore(OUTBOX_STORE).delete(clientId)
        await transactionDone(tx)
      } catch (error) {
        noteDeviceStorageFailure(OUTBOX_FAILURE_KEY, 'write', error)
      }
    },
    async listHeld() {
      const db = await open()
      // No IndexedDB: the page keeps held rows in memory. That storage is the one that refused.
      if (!db) return []
      try {
        const tx = db.transaction(HELD_STORE, 'readonly')
        const rows = await requestResult(
          tx.objectStore(HELD_STORE).getAll() as IDBRequest<StoredHeldRow[]>,
        )
        return rows.filter((row) => typeof row?.clientId === 'string')
      } catch (error) {
        noteDeviceStorageFailure(OUTBOX_FAILURE_KEY, 'read', error)
        return []
      }
    },
    async putHeld(row) {
      const db = await open()
      if (!db) return
      try {
        const tx = db.transaction(HELD_STORE, 'readwrite')
        tx.objectStore(HELD_STORE).put(row)
        await transactionDone(tx)
      } catch (error) {
        // The row stays in memory for this page, which is where it was before this store existed.
        noteDeviceStorageFailure(OUTBOX_FAILURE_KEY, 'write', error)
      }
    },
    async removeHeld(clientId) {
      const db = await open()
      if (!db) return
      try {
        const tx = db.transaction(HELD_STORE, 'readwrite')
        tx.objectStore(HELD_STORE).delete(clientId)
        await transactionDone(tx)
      } catch (error) {
        noteDeviceStorageFailure(OUTBOX_FAILURE_KEY, 'write', error)
      }
    },
  }
}
