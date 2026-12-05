// @vitest-environment happy-dom
/**
 * CAP-4 (spec 17.06 CAP-004): the capture outbox lives in IndexedDB.
 *
 * happy-dom has no IndexedDB and this repo has no fake-indexeddb, so a small stand-in sits here:
 * one object store, a keyPath, `queuedAt` and `state` indexes, and transactions that complete after
 * their requests, which is all the outbox backend uses.
 */
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import {
  QUEUE_POISON_ATTEMPTS,
  outboxDrainOrder,
  outboxAfterFailure,
  outboxCounts,
  type OutboxItem,
} from '@learning-hub/core/capture'
import {
  LEGACY_OUTBOX_KEY,
  OUTBOX_DB_NAME,
  OUTBOX_STORE,
  createIdbRowBackend,
  type StoredOutboxItem,
} from '@/lib/capture-outbox-idb'
import { createDurableOutboxStore, drainOutboxDurably } from '@/lib/capture-outbox-store'
import { clearDeviceStorageFailures, deviceStorageFailures } from '@/lib/device-storage'

type Handler = (() => void) | null

interface FakeDb {
  stores: Map<string, Map<string, StoredOutboxItem>>
  indexes: string[]
  opens: number
}

function fakeIndexedDb(options: { failPut?: boolean } = {}) {
  const dbs = new Map<string, FakeDb>()
  const factory = {
    open(name: string) {
      const request: {
        result: unknown
        error: Error | null
        onsuccess: Handler
        onerror: Handler
        onupgradeneeded: Handler
        onblocked: Handler
      } = {
        result: null,
        error: null,
        onsuccess: null,
        onerror: null,
        onupgradeneeded: null,
        onblocked: null,
      }
      const fresh = !dbs.has(name)
      const state: FakeDb = dbs.get(name) ?? { stores: new Map(), indexes: [], opens: 0 }
      dbs.set(name, state)
      state.opens += 1
      const db = {
        onversionchange: null as Handler,
        close() {},
        objectStoreNames: { contains: (n: string) => state.stores.has(n) },
        createObjectStore(n: string) {
          state.stores.set(n, new Map())
          return {
            createIndex(index: string) {
              state.indexes.push(index)
            },
          }
        },
        transaction(storeName: string) {
          const rows = state.stores.get(storeName) as Map<string, StoredOutboxItem>
          const tx: {
            error: Error | null
            oncomplete: Handler
            onerror: Handler
            onabort: Handler
            objectStore: (n: string) => unknown
          } = {
            error: null,
            oncomplete: null,
            onerror: null,
            onabort: null,
            objectStore: () => store,
          }
          let pending = 0
          let failed = false
          const settle = () => {
            setTimeout(() => {
              pending -= 1
              if (pending <= 0) (failed ? tx.onabort : tx.oncomplete)?.()
            }, 0)
          }
          const run = <T>(work: () => T) => {
            const req: {
              result: T | undefined
              error: Error | null
              onsuccess: Handler
              onerror: Handler
            } = {
              result: undefined,
              error: null,
              onsuccess: null,
              onerror: null,
            }
            pending += 1
            setTimeout(() => {
              try {
                req.result = work()
                req.onsuccess?.()
              } catch (e) {
                failed = true
                req.error = e as Error
                tx.error = e as Error
                req.onerror?.()
              }
              settle()
            }, 0)
            return req
          }
          const sorted = () => [...rows.values()].sort((a, b) => a.queuedAt - b.queuedAt)
          const store = {
            put: (row: StoredOutboxItem) =>
              run(() => {
                if (options.failPut)
                  throw Object.assign(new Error('quota'), { name: 'QuotaExceededError' })
                rows.set(row.clientId, structuredClone(row))
                return row.clientId
              }),
            get: (key: string) => run(() => rows.get(key)),
            delete: (key: string) => run(() => void rows.delete(key)),
            getAllKeys: () => run(() => [...rows.keys()]),
            index: () => ({ getAll: () => run(() => sorted().map((r) => structuredClone(r))) }),
          }
          return tx
        },
      }
      request.result = db
      setTimeout(() => {
        if (fresh) request.onupgradeneeded?.()
        request.onsuccess?.()
      }, 0)
      return request
    },
  }
  return { factory: factory as unknown as IDBFactory, dbs }
}

function row(clientId: string, queuedAt: number, extra: Partial<OutboxItem> = {}): OutboxItem {
  return {
    clientId,
    accountId: 'local',
    path: '/api/hud/capture',
    body: { text: clientId },
    queuedAt,
    tries: 0,
    state: 'waiting',
    ...extra,
  }
}

const realIndexedDb = (globalThis as { indexedDB?: IDBFactory }).indexedDB

beforeEach(() => {
  window.localStorage.clear()
  clearDeviceStorageFailures()
})
afterEach(() => {
  ;(globalThis as { indexedDB?: unknown }).indexedDB = realIndexedDb
})

describe('outbox in IndexedDB', () => {
  it('creates the outbox store with the queuedAt and state indexes and lists oldest first', async () => {
    const { factory, dbs } = fakeIndexedDb()
    const store = createDurableOutboxStore(createIdbRowBackend({ factory: () => factory }))
    await store.put(row('b', 20))
    await store.put(row('a', 10))
    expect((await store.list()).map((i) => i.clientId)).toEqual(['a', 'b'])
    const db = dbs.get(OUTBOX_DB_NAME)
    expect(db?.stores.has(OUTBOX_STORE)).toBe(true)
    expect(db?.indexes).toEqual(['queuedAt', 'state'])
    expect(store.isHeld('a')).toBe(false)
  })

  it('survives a reload: a second backend over the same database sees the rows', async () => {
    const { factory } = fakeIndexedDb()
    await createDurableOutboxStore(createIdbRowBackend({ factory: () => factory })).put(row('a', 1))
    const reopened = createDurableOutboxStore(createIdbRowBackend({ factory: () => factory }))
    expect((await reopened.list()).map((i) => i.clientId)).toEqual(['a'])
  })

  it('put replaces a row with the same clientId and remove deletes it', async () => {
    const { factory } = fakeIndexedDb()
    const store = createDurableOutboxStore(createIdbRowBackend({ factory: () => factory }))
    await store.put(row('a', 1))
    await store.put(row('a', 1, { tries: 3 }))
    expect((await store.list()).map((i) => i.tries)).toEqual([3])
    await store.remove('a')
    expect(await store.list()).toEqual([])
  })

  it('migrates the legacy localStorage outbox on first read and deletes the old key', async () => {
    window.localStorage.setItem(LEGACY_OUTBOX_KEY, JSON.stringify([row('old', 5), { junk: true }]))
    const { factory } = fakeIndexedDb()
    const store = createDurableOutboxStore(createIdbRowBackend({ factory: () => factory }))
    expect((await store.list()).map((i) => i.clientId)).toEqual(['old'])
    expect(window.localStorage.getItem(LEGACY_OUTBOX_KEY)).toBeNull()
  })

  it('does not overwrite a row IndexedDB already holds with its legacy twin', async () => {
    const { factory } = fakeIndexedDb()
    await createDurableOutboxStore(createIdbRowBackend({ factory: () => factory })).put(
      row('a', 1, { tries: 2 }),
    )
    window.localStorage.setItem(LEGACY_OUTBOX_KEY, JSON.stringify([row('a', 1), row('b', 2)]))
    const store = createDurableOutboxStore(createIdbRowBackend({ factory: () => factory }))
    const items = await store.list()
    expect(items.map((i) => [i.clientId, i.tries])).toEqual([
      ['a', 2],
      ['b', 0],
    ])
  })

  it('uses localStorage only when there is no IndexedDB', async () => {
    const store = createDurableOutboxStore(createIdbRowBackend({ factory: () => null }))
    await store.put(row('a', 1))
    expect(JSON.parse(window.localStorage.getItem(LEGACY_OUTBOX_KEY) ?? '[]')).toHaveLength(1)
    expect((await store.list()).map((i) => i.clientId)).toEqual(['a'])
  })

  it('holds the capture and records the failure when IndexedDB refuses the write', async () => {
    const { factory } = fakeIndexedDb({ failPut: true })
    const store = createDurableOutboxStore(createIdbRowBackend({ factory: () => factory }))
    await store.put(row('a', 1))
    expect(store.isHeld('a')).toBe(true)
    expect(await store.list()).toEqual([])
    const failure = deviceStorageFailures().find((f) => f.key === 'capture_outbox')
    expect(failure).toMatchObject({ kind: 'write', reason: 'full' })
  })

  it('falls back to localStorage and records the failure when the open is refused', async () => {
    const refused = {
      open() {
        const request = { onerror: null as Handler, error: new Error('denied'), result: null }
        setTimeout(() => request.onerror?.(), 0)
        return request
      },
    } as unknown as IDBFactory
    const store = createDurableOutboxStore(createIdbRowBackend({ factory: () => refused }))
    await store.put(row('a', 1))
    expect((await store.list()).map((i) => i.clientId)).toEqual(['a'])
    expect(deviceStorageFailures().some((f) => f.key === 'capture_outbox')).toBe(true)
  })
})

describe('outbox drain order and parking', () => {
  it('drains oldest first and skips parked rows', () => {
    const items = [row('c', 30), row('a', 10), row('p', 5, { state: 'failed' }), row('b', 20)]
    expect(outboxDrainOrder(items).map((i) => i.clientId)).toEqual(['a', 'b', 'c'])
  })

  it('reads a crash-orphaned sending row as pending', () => {
    expect(outboxDrainOrder([row('a', 1, { state: 'sending' })]).map((i) => i.clientId)).toEqual([
      'a',
    ])
  })

  it('parks a row with its reason at the fifth failure through recordDurableFailure', () => {
    let current = row('a', 1)
    for (let i = 1; i < QUEUE_POISON_ATTEMPTS; i += 1) {
      const r = outboxAfterFailure(current, 'offline')
      expect(r.parked).toBe(false)
      expect(r.item.state).toBe('waiting')
      current = r.item
    }
    const last = outboxAfterFailure(current, 'offline')
    expect(last.parked).toBe(true)
    expect(last.item).toMatchObject({ state: 'failed', tries: 5, lastReason: 'offline' })
  })

  it('sends in order, removes sent rows, parks a 4xx and leaves another account alone', async () => {
    const { factory } = fakeIndexedDb()
    const store = createDurableOutboxStore(createIdbRowBackend({ factory: () => factory }))
    await store.put(row('late', 30))
    await store.put(row('early', 10))
    await store.put(row('bad', 20))
    await store.put(row('other', 5, { accountId: 'someone' }))
    const order: string[] = []
    const result = await drainOutboxDurably(store, 'local', async (item) => {
      order.push(item.clientId)
      return item.clientId === 'bad' ? 'failed' : 'sent'
    })
    expect(order).toEqual(['early', 'bad', 'late'])
    expect(result).toEqual({ sent: 2, retry: 0, failed: 1, skippedOtherAccount: 1 })
    const left = await store.list()
    expect(left.map((i) => [i.clientId, i.state])).toEqual([
      ['other', 'waiting'],
      ['bad', 'failed'],
    ])
  })

  it('keeps a retried row waiting with one more try, and visits each row once per drain', async () => {
    const { factory } = fakeIndexedDb()
    const store = createDurableOutboxStore(createIdbRowBackend({ factory: () => factory }))
    await store.put(row('a', 1))
    let calls = 0
    const result = await drainOutboxDurably(store, 'local', async () => {
      calls += 1
      return 'retry'
    })
    expect(calls).toBe(1)
    expect(result.retry).toBe(1)
    expect(await store.list()).toMatchObject([{ clientId: 'a', state: 'waiting', tries: 1 }])
  })

  it('holds 300 captures with no quota error and counts them by state', async () => {
    const { factory } = fakeIndexedDb()
    const store = createDurableOutboxStore(createIdbRowBackend({ factory: () => factory }))
    for (let i = 0; i < 300; i += 1) {
      await store.put(row(`c${i}`, i, i % 100 === 0 ? { state: 'failed', tries: 5 } : {}))
    }
    const items = await store.list()
    expect(items).toHaveLength(300)
    expect(store.held()).toEqual([])
    expect(outboxCounts(items)).toEqual({ pending: 297, sending: 0, parked: 3, done: 0 })
  })
})
