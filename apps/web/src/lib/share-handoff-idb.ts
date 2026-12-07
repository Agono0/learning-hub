/**
 * The share handoff container (spec 17.03 SHR-003, CAP-10).
 *
 * The payload bodies live in the `share_handoff` store of the capture database, beside the outbox.
 * localStorage keeps only the pointer list (`lh.share.handoff.v1`: ids, sizes, savedAt and the
 * dropped count), so a pointer is small and the bodies do not count against the origin's 5 MB
 * localStorage budget. The 20 MB cap is checked against the sizes stored in the container before a
 * push, and a push that would break a cap is refused with a count instead of dropping older shares.
 * A payload larger than the cap is kept by reference and adds nothing to the container size.
 *
 * Both ways a share arrives, the POST share target (the sheet registers what the route kept) and
 * the in-app save that found the outbox full, go through `admit`, and both drain through `peek`
 * and `clearAll`: one container, one order, one clear.
 *
 * Nothing here throws into a render. With no IndexedDB, or a refused open, the bodies fall back to
 * the legacy localStorage payload key.
 */
import {
  EMPTY_HANDOFF,
  admitHandoff,
  type HandoffEntry,
  type HandoffQueue,
  type HandoffRefusal,
} from '@learning-hub/core/capture/share-handoff'
import {
  OUTBOX_FAILURE_KEY,
  SHARE_HANDOFF_STORE,
  currentFactory,
  openOutboxDb,
  requestResult,
  transactionDone,
} from '@/lib/capture-outbox-idb'
import { noteDeviceStorageFailure } from '@/lib/device-storage'

export const HANDOFF_POINTER_KEY = 'lh.share.handoff.v1'
/** Where the bodies lived before IndexedDB. Moved in on first use, then deleted. */
export const HANDOFF_LEGACY_PAYLOADS_KEY = 'lh.share.handoff.payloads.v1'

export interface HandoffPayload {
  text: string
  url: string
  title: string
}

interface HandoffRow {
  id: string
  byteSize: number
  byReference: boolean
  payload: HandoffPayload | null
}

export interface AdmitResult {
  accepted: boolean
  refusal: HandoffRefusal | null
  /** Shares refused so far, the count the sheet shows. */
  dropped: number
}

export interface HandoffItem {
  entry: HandoffEntry
  payload: HandoffPayload | null
}

export interface ShareHandoffStore {
  admit(entry: HandoffEntry, payload: HandoffPayload | null): Promise<AdmitResult>
  /** The container in drain order (oldest first) without clearing it. */
  peek(): Promise<{ items: HandoffItem[]; dropped: number }>
  /** One step: every body and the pointer list. */
  clearAll(): Promise<void>
  /** Drop one entry, for a share the sheet saved itself. */
  remove(id: string): Promise<void>
  /** Bytes held in the container: the sum of stored sizes, by-reference entries excluded. */
  sizeBytes(): Promise<number>
}

function readPointer(): HandoffQueue {
  if (typeof window === 'undefined') return EMPTY_HANDOFF
  try {
    const raw = window.localStorage.getItem(HANDOFF_POINTER_KEY)
    const parsed = raw === null ? null : (JSON.parse(raw) as Partial<HandoffQueue> | null)
    if (parsed === null || !Array.isArray(parsed.entries)) return EMPTY_HANDOFF
    return {
      entries: parsed.entries.filter((e): e is HandoffEntry => typeof e?.id === 'string'),
      dropped: typeof parsed.dropped === 'number' ? parsed.dropped : 0,
    }
  } catch {
    return EMPTY_HANDOFF
  }
}

function writePointer(queue: HandoffQueue): boolean {
  if (typeof window === 'undefined') return false
  try {
    window.localStorage.setItem(HANDOFF_POINTER_KEY, JSON.stringify(queue))
    return true
  } catch {
    return false
  }
}

function readLegacyPayloads(): Record<string, HandoffPayload> {
  if (typeof window === 'undefined') return {}
  try {
    const parsed: unknown = JSON.parse(
      window.localStorage.getItem(HANDOFF_LEGACY_PAYLOADS_KEY) ?? '{}',
    )
    return parsed !== null && typeof parsed === 'object' && !Array.isArray(parsed)
      ? (parsed as Record<string, HandoffPayload>)
      : {}
  } catch {
    return {}
  }
}

function writeLegacyPayloads(payloads: Record<string, HandoffPayload>): boolean {
  try {
    window.localStorage.setItem(HANDOFF_LEGACY_PAYLOADS_KEY, JSON.stringify(payloads))
    return true
  } catch {
    return false
  }
}

function dropLegacyPayloads(): void {
  try {
    window.localStorage.removeItem(HANDOFF_LEGACY_PAYLOADS_KEY)
  } catch {
    // The bodies are already in IndexedDB and are not moved twice.
  }
}

export function createShareHandoffStore(
  options: { factory?: () => IDBFactory | null } = {},
): ShareHandoffStore {
  const getFactory = options.factory ?? currentFactory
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
    return ready
  }

  /** Legacy bodies move into IndexedDB, and the legacy key is deleted only after that completed. */
  async function migrateLegacy(db: IDBDatabase): Promise<void> {
    const legacy = readLegacyPayloads()
    if (typeof window === 'undefined') return
    try {
      if (window.localStorage.getItem(HANDOFF_LEGACY_PAYLOADS_KEY) === null) return
    } catch {
      // A blocked profile holds no legacy payloads we can read, so there is nothing to move.
      return
    }
    const queue = readPointer()
    const have = new Set(
      (
        await requestResult(
          db
            .transaction(SHARE_HANDOFF_STORE, 'readonly')
            .objectStore(SHARE_HANDOFF_STORE)
            .getAllKeys(),
        )
      ).map(String),
    )
    const missing = queue.entries.filter((e) => !have.has(e.id) && legacy[e.id] !== undefined)
    if (missing.length > 0) {
      const tx = db.transaction(SHARE_HANDOFF_STORE, 'readwrite')
      for (const e of missing) {
        const row: HandoffRow = {
          id: e.id,
          byteSize: e.byteSize,
          byReference: e.byReference,
          payload: legacy[e.id],
        }
        tx.objectStore(SHARE_HANDOFF_STORE).put(row)
      }
      await transactionDone(tx)
    }
    dropLegacyPayloads()
  }

  async function rows(db: IDBDatabase): Promise<HandoffRow[]> {
    const tx = db.transaction(SHARE_HANDOFF_STORE, 'readonly')
    return requestResult(tx.objectStore(SHARE_HANDOFF_STORE).getAll() as IDBRequest<HandoffRow[]>)
  }

  async function storedBytes(db: IDBDatabase | null, queue: HandoffQueue): Promise<number> {
    if (!db) {
      const payloads = readLegacyPayloads()
      return queue.entries.reduce(
        (sum, e) => sum + (e.byReference || payloads[e.id] === undefined ? 0 : e.byteSize),
        0,
      )
    }
    try {
      return (await rows(db)).reduce((sum, r) => sum + (r.byReference ? 0 : r.byteSize), 0)
    } catch (error) {
      noteDeviceStorageFailure(OUTBOX_FAILURE_KEY, 'read', error)
      return 0
    }
  }

  return {
    async admit(entry, payload) {
      const db = await open()
      const queue = readPointer()
      const result = admitHandoff(queue, entry, await storedBytes(db, queue))
      if (!result.accepted) {
        writePointer(result.queue)
        return { accepted: false, refusal: result.refusal, dropped: result.queue.dropped }
      }
      let stored = false
      if (!db) {
        const payloads = readLegacyPayloads()
        if (payload !== null) payloads[entry.id] = payload
        stored = writeLegacyPayloads(payloads)
      } else {
        try {
          const tx = db.transaction(SHARE_HANDOFF_STORE, 'readwrite')
          const row: HandoffRow = {
            id: entry.id,
            byteSize: entry.byteSize,
            byReference: entry.byReference,
            payload,
          }
          tx.objectStore(SHARE_HANDOFF_STORE).put(row)
          await transactionDone(tx)
          stored = true
        } catch (error) {
          noteDeviceStorageFailure(OUTBOX_FAILURE_KEY, 'write', error)
        }
      }
      // The pointer is written only after the body is stored, so a pointer never names nothing.
      if (!stored || !writePointer(result.queue)) {
        return { accepted: false, refusal: 'bytes', dropped: queue.dropped + 1 }
      }
      return { accepted: true, refusal: null, dropped: result.queue.dropped }
    },
    async peek() {
      const db = await open()
      const queue = readPointer()
      let bodies = new Map<string, HandoffPayload | null>()
      if (!db) {
        const payloads = readLegacyPayloads()
        bodies = new Map(queue.entries.map((e) => [e.id, payloads[e.id] ?? null]))
      } else {
        try {
          bodies = new Map((await rows(db)).map((r) => [r.id, r.payload]))
        } catch (error) {
          noteDeviceStorageFailure(OUTBOX_FAILURE_KEY, 'read', error)
        }
      }
      const items = [...queue.entries]
        .sort((a, b) => a.savedAt - b.savedAt)
        .map((entry) => ({ entry, payload: bodies.get(entry.id) ?? null }))
      return { items, dropped: queue.dropped }
    },
    async clearAll() {
      const db = await open()
      if (db) {
        try {
          const tx = db.transaction(SHARE_HANDOFF_STORE, 'readwrite')
          tx.objectStore(SHARE_HANDOFF_STORE).clear()
          await transactionDone(tx)
        } catch (error) {
          noteDeviceStorageFailure(OUTBOX_FAILURE_KEY, 'write', error)
          return
        }
      } else {
        dropLegacyPayloads()
      }
      writePointer(EMPTY_HANDOFF)
    },
    async remove(id) {
      const db = await open()
      if (db) {
        try {
          const tx = db.transaction(SHARE_HANDOFF_STORE, 'readwrite')
          tx.objectStore(SHARE_HANDOFF_STORE).delete(id)
          await transactionDone(tx)
        } catch (error) {
          noteDeviceStorageFailure(OUTBOX_FAILURE_KEY, 'write', error)
          return
        }
      } else {
        const payloads = readLegacyPayloads()
        delete payloads[id]
        writeLegacyPayloads(payloads)
      }
      const queue = readPointer()
      writePointer({ entries: queue.entries.filter((e) => e.id !== id), dropped: queue.dropped })
    },
    async sizeBytes() {
      const db = await open()
      return storedBytes(db, readPointer())
    },
  }
}

export const shareHandoffStore: ShareHandoffStore = createShareHandoffStore()
