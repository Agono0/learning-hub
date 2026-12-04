// @vitest-environment happy-dom
/**
 * CAP-10 (SHR-003): the share handoff container is IndexedDB, with a pointer list in localStorage.
 *
 * Claims: bodies are stored in the `share_handoff` store beside the outbox and not in localStorage;
 * ten queued shares drain in order and clear in one step; the eleventh is refused with a count and
 * the ten are kept; the 20 MB cap is summed over stored sizes; a 30 MB payload is held by reference
 * and adds nothing to the container size; the legacy payload key moves in and is deleted.
 */
import { beforeEach, describe, expect, it } from 'vitest'
import {
  HANDOFF_MAX_BYTES,
  admitHandoff,
  type HandoffEntry,
} from '@learning-hub/core/capture/share-handoff'
import { OUTBOX_DB_NAME, SHARE_HANDOFF_STORE } from '@/lib/capture-outbox-idb'
import {
  HANDOFF_LEGACY_PAYLOADS_KEY,
  HANDOFF_POINTER_KEY,
  createShareHandoffStore,
} from '@/lib/share-handoff-idb'

type Handler = (() => void) | null

/** A stand-in for IndexedDB: named stores keyed by `keyPath`, put/get/getAll/getAllKeys/delete/clear. */
function fakeIndexedDb() {
  const dbs = new Map<string, Map<string, Map<string, unknown>>>()
  const keyPaths = new Map<string, string>()
  const factory = {
    open(name: string) {
      const request = {
        result: null as unknown,
        error: null as Error | null,
        onsuccess: null as Handler,
        onerror: null as Handler,
        onupgradeneeded: null as Handler,
        onblocked: null as Handler,
      }
      const fresh = !dbs.has(name)
      const stores = dbs.get(name) ?? new Map<string, Map<string, unknown>>()
      dbs.set(name, stores)
      const db = {
        onversionchange: null as Handler,
        close() {},
        objectStoreNames: { contains: (n: string) => stores.has(n) },
        createObjectStore(n: string, opts: { keyPath: string }) {
          stores.set(n, new Map())
          keyPaths.set(n, opts.keyPath)
          return { createIndex() {} }
        },
        transaction(storeName: string) {
          const rows = stores.get(storeName) as Map<string, unknown>
          const keyPath = keyPaths.get(storeName) as string
          const tx = {
            error: null as Error | null,
            oncomplete: null as Handler,
            onerror: null as Handler,
            onabort: null as Handler,
            objectStore: () => store,
          }
          let pending = 0
          const run = <T>(work: () => T) => {
            const req = {
              result: undefined as T | undefined,
              error: null as Error | null,
              onsuccess: null as Handler,
              onerror: null as Handler,
            }
            pending += 1
            setTimeout(() => {
              req.result = work()
              req.onsuccess?.()
              setTimeout(() => {
                pending -= 1
                if (pending <= 0) tx.oncomplete?.()
              }, 0)
            }, 0)
            return req
          }
          const store = {
            put: (row: Record<string, unknown>) =>
              run(() => {
                rows.set(String(row[keyPath]), structuredClone(row))
                return row[keyPath]
              }),
            delete: (key: string) => run(() => void rows.delete(key)),
            clear: () => run(() => void rows.clear()),
            getAll: () => run(() => [...rows.values()].map((r) => structuredClone(r))),
            getAllKeys: () => run(() => [...rows.keys()]),
          }
          return tx
        },
      }
      request.result = db
      setTimeout(() => {
        if (fresh) {
          request.onupgradeneeded?.()
        }
        request.onsuccess?.()
      }, 0)
      return request
    },
  }
  return { factory: factory as unknown as IDBFactory, dbs }
}

function entry(id: string, savedAt: number, byteSize = 100, byReference = false): HandoffEntry {
  return { id, byteSize, byReference, tempFileRef: byReference ? `${id}.bin` : null, savedAt }
}
const body = (id: string) => ({ text: `text ${id}`, url: '', title: '' })

beforeEach(() => window.localStorage.clear())

describe('share handoff container in IndexedDB', () => {
  it('keeps bodies in the share_handoff store and only pointers in localStorage', async () => {
    const { factory, dbs } = fakeIndexedDb()
    const store = createShareHandoffStore({ factory: () => factory })
    expect((await store.admit(entry('a', 1), body('a'))).accepted).toBe(true)
    const rows = dbs.get(OUTBOX_DB_NAME)?.get(SHARE_HANDOFF_STORE)
    expect([...(rows?.keys() ?? [])]).toEqual(['a'])
    const pointer = window.localStorage.getItem(HANDOFF_POINTER_KEY) ?? ''
    expect(pointer).not.toContain('text a')
    expect(window.localStorage.getItem(HANDOFF_LEGACY_PAYLOADS_KEY)).toBeNull()
  })

  it('ten shares queued while closed drain in order on the next launch and clear in one step', async () => {
    const { factory } = fakeIndexedDb()
    const first = createShareHandoffStore({ factory: () => factory })
    for (let i = 9; i >= 0; i -= 1) await first.admit(entry(`s${i}`, 100 + i), body(`s${i}`))
    const next = createShareHandoffStore({ factory: () => factory })
    const { items } = await next.peek()
    expect(items.map((i) => i.entry.id)).toEqual(Array.from({ length: 10 }, (_, i) => `s${i}`))
    expect(items[0].payload?.text).toBe('text s0')
    await next.clearAll()
    expect((await next.peek()).items).toEqual([])
    expect(await next.sizeBytes()).toBe(0)
  })

  it('refuses the eleventh with a count and keeps the ten', async () => {
    const { factory } = fakeIndexedDb()
    const store = createShareHandoffStore({ factory: () => factory })
    for (let i = 0; i < 10; i += 1) await store.admit(entry(`s${i}`, i), body(`s${i}`))
    const eleventh = await store.admit(entry('s10', 10), body('s10'))
    expect(eleventh).toEqual({ accepted: false, refusal: 'items', dropped: 1 })
    const { items, dropped } = await store.peek()
    expect(items).toHaveLength(10)
    expect(items.some((i) => i.entry.id === 's10')).toBe(false)
    expect(dropped).toBe(1)
  })

  it('sums stored sizes against 20 MB before a push and refuses the one that would not fit', async () => {
    const { factory } = fakeIndexedDb()
    const store = createShareHandoffStore({ factory: () => factory })
    const big = 12 * 1024 * 1024
    expect((await store.admit(entry('a', 1, big), body('a'))).accepted).toBe(true)
    const second = await store.admit(entry('b', 2, big), body('b'))
    expect(second).toEqual({ accepted: false, refusal: 'bytes', dropped: 1 })
    expect(await store.sizeBytes()).toBe(big)
  })

  it('holds a 30 MB payload by reference without adding to the container size', async () => {
    const { factory } = fakeIndexedDb()
    const store = createShareHandoffStore({ factory: () => factory })
    await store.admit(entry('small', 1, 500), body('small'))
    const before = await store.sizeBytes()
    const result = await store.admit(entry('huge', 2, 30 * 1024 * 1024, true), null)
    expect(result.accepted).toBe(true)
    expect(await store.sizeBytes()).toBe(before)
    expect((await store.peek()).items.map((i) => i.entry.id)).toEqual(['small', 'huge'])
  })

  it('moves the legacy localStorage bodies into IndexedDB and deletes the legacy key', async () => {
    window.localStorage.setItem(
      HANDOFF_POINTER_KEY,
      JSON.stringify({ entries: [entry('old', 5)], dropped: 2 }),
    )
    window.localStorage.setItem(
      HANDOFF_LEGACY_PAYLOADS_KEY,
      JSON.stringify({ old: { text: 'from before', url: '', title: '' } }),
    )
    const { factory, dbs } = fakeIndexedDb()
    const store = createShareHandoffStore({ factory: () => factory })
    const { items, dropped } = await store.peek()
    expect(items[0].payload?.text).toBe('from before')
    expect(dropped).toBe(2)
    expect(window.localStorage.getItem(HANDOFF_LEGACY_PAYLOADS_KEY)).toBeNull()
    expect(dbs.get(OUTBOX_DB_NAME)?.get(SHARE_HANDOFF_STORE)?.has('old')).toBe(true)
  })

  it('falls back to localStorage bodies when the page has no IndexedDB', async () => {
    const store = createShareHandoffStore({ factory: () => null })
    expect((await store.admit(entry('a', 1), body('a'))).accepted).toBe(true)
    expect((await store.peek()).items[0].payload?.text).toBe('text a')
    await store.clearAll()
    expect((await store.peek()).items).toEqual([])
  })

  it('admitHandoff never drops an older share to make room', () => {
    const queue = { entries: [entry('a', 1, HANDOFF_MAX_BYTES)], dropped: 0 }
    const result = admitHandoff(queue, entry('b', 2, 1))
    expect(result.accepted).toBe(false)
    expect(result.queue.entries.map((e) => e.id)).toEqual(['a'])
    expect(result.queue.dropped).toBe(1)
  })
})
