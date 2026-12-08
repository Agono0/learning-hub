import { describe, expect, it } from 'vitest'
import type { OutboxItem } from '@learning-hub/core/capture'
import { createOutboxStore, type StorageEnv } from '@/lib/capture-outbox-store'

/**
 * CRL-005 (spec 17.08): a capture the device cannot store is held, not silently dropped.
 *
 * The device refuses a write when its storage is full or blocked, and `writeDeviceStorage` reports
 * that as `false` rather than throwing. The store used to ignore the answer, so the page said
 * "Saved" about an item that was already gone. These cases pin the answer the surface depends on.
 */
function item(clientId = 'c1'): OutboxItem {
  return {
    clientId,
    accountId: 'local',
    path: '/api/hud/capture',
    body: { text: 'a capture' },
    queuedAt: 1,
    tries: 0,
    state: 'waiting',
  }
}

describe('capture outbox: a refused write is held, not lost', () => {
  it('holds the item and keeps it out of the queue when the device refuses the write', async () => {
    const store = createOutboxStore({ read: () => [], write: () => false })
    await store.put(item())
    expect(await store.list()).toEqual([])
    expect(store.isHeld('c1')).toBe(true)
    expect(store.held()).toHaveLength(1)
  })

  it('reports the held item as blocked storage with the text kept', async () => {
    const store = createOutboxStore({ read: () => [], write: () => false })
    await store.put(item())
    expect(store.held()[0]).toMatchObject({ state: 'blocked_storage', textKept: true })
    expect(store.held()[0]?.item.clientId).toBe('c1')
  })

  it('treats a write that claims success but stores nothing as refused', async () => {
    // A quota check can pass and the write still not land; the store trusts the read-back, not the
    // return value alone.
    const store = createOutboxStore({ read: () => [], write: () => true })
    await store.put(item())
    expect(store.isHeld('c1')).toBe(true)
  })

  it('does not hold an item the device stored', async () => {
    let stored: OutboxItem[] = []
    const store = createOutboxStore({
      read: () => stored,
      write: (items) => {
        stored = items
        return true
      },
    })
    await store.put(item())
    expect(store.isHeld('c1')).toBe(false)
    expect(await store.list()).toHaveLength(1)
  })
})

/** A device whose free space and cache the test controls. */
function device(free: number | null, cache = 0) {
  const state = { free, cache, cleared: 0 }
  const env: StorageEnv = {
    freeBytes: async () => state.free,
    cacheBytes: async () => state.cache,
    clearCaches: async () => {
      const gone = state.cache
      state.cache = 0
      state.free = state.free === null ? null : state.free + gone
      state.cleared += gone
      return gone
    },
  }
  return { state, env }
}

function backend(accepts: () => boolean) {
  let stored: OutboxItem[] = []
  return {
    read: () => stored,
    write: (items: OutboxItem[]) => {
      if (!accepts()) return false
      stored = items
      return true
    },
  }
}

describe('capture outbox: the storage guard (CRL-005)', () => {
  const needed = JSON.stringify(item()).length

  it('writes at once when the device has room and clears nothing', async () => {
    const d = device(needed * 10, 5000)
    const store = createOutboxStore(
      backend(() => true),
      d.env,
    )
    await store.put(item())
    expect(store.isHeld('c1')).toBe(false)
    expect(d.state.cleared).toBe(0)
  })

  it('holds a refused capture with both numbers and what clearing gave back', async () => {
    const d = device(10, 40)
    const store = createOutboxStore(
      backend(() => true),
      d.env,
    )
    await store.put(item())
    expect(await store.list()).toEqual([])
    expect(store.held()[0]).toMatchObject({
      state: 'blocked_storage',
      textKept: true,
      neededBytes: needed,
      availableBytes: 50,
      freedBytes: 40,
    })
  })

  it('clears the cache, then writes, and reports the freed bytes when that is enough', async () => {
    const d = device(needed - 30, 500)
    const store = createOutboxStore(
      backend(() => true),
      d.env,
    )
    await store.put(item())
    expect(store.isHeld('c1')).toBe(false)
    expect(await store.list()).toHaveLength(1)
    expect(store.freedFor('c1')).toBe(500)
  })

  it('treats an unknown estimate as room and just writes', async () => {
    const d = device(null)
    const store = createOutboxStore(
      backend(() => true),
      d.env,
    )
    await store.put(item())
    expect(store.isHeld('c1')).toBe(false)
  })

  it('does not retry below the free-space floor, and retries by itself above it', async () => {
    const d = device(100)
    const store = createOutboxStore(
      backend(() => true),
      d.env,
    )
    await store.put(item())
    expect(store.isHeld('c1')).toBe(true)
    expect(await store.retryAllHeld()).toBe(0)
    expect(store.isHeld('c1')).toBe(true)
    d.state.free = 300 * 1024 * 1024
    expect(await store.retryAllHeld()).toBe(1)
    expect(store.isHeld('c1')).toBe(false)
    expect(await store.list()).toHaveLength(1)
  })

  it('lets a person retry below the floor once the capture fits', async () => {
    const d = device(100)
    const store = createOutboxStore(
      backend(() => true),
      d.env,
    )
    await store.put(item())
    expect(await store.retryHeld('c1', { manual: true })).toBe(false)
    d.state.free = needed + 10
    expect(await store.retryHeld('c1', { manual: true })).toBe(true)
  })

  it('retryHeld succeeds once the backend accepts the write', async () => {
    let open = false
    const d = device(300 * 1024 * 1024)
    const store = createOutboxStore(
      backend(() => open),
      d.env,
    )
    await store.put(item())
    expect(store.isHeld('c1')).toBe(true)
    open = true
    expect(await store.retryHeld('c1')).toBe(true)
    expect(store.held()).toEqual([])
  })
})

describe('capture outbox: every reader of the store sees the same queue', () => {
  it('tells a second reader when a row is queued and when it leaves', async () => {
    // The share sheet writes the outbox and the share page's "Waiting to send" panel lists it. The
    // panel used to read the store once, on mount, so a row the sheet queued stayed invisible and
    // the panel said "Nothing is waiting" over a capture the store held.
    let stored: OutboxItem[] = []
    const store = createOutboxStore({
      read: () => stored,
      write: (items) => {
        stored = items
        return true
      },
    })
    const seen: number[] = []
    const stop = store.onChange(() => seen.push(stored.length))
    await store.put(item())
    expect(seen).toEqual([1])
    await store.remove('c1')
    expect(seen).toEqual([1, 0])
    stop()
    await store.put(item())
    expect(seen).toEqual([1, 0])
  })

  it('tells the readers when a row is held instead of stored', async () => {
    const d = device(10, 0)
    const store = createOutboxStore(
      backend(() => true),
      d.env,
    )
    let notified = 0
    store.onChange(() => {
      notified += 1
    })
    await store.put(item())
    expect(store.isHeld('c1')).toBe(true)
    expect(notified).toBe(1)
  })

  it('writes a capture that fits even on a device below the 200 MB floor', async () => {
    // CRL-005 refuses on the fit: `availableBytes >= neededBytes` is the whole rule, and
    // `retriesWhenFree` uses the 200 MB floor only to decide when a HELD row may be tried again.
    // QCP-010 says the same from the other side - under the floor a device still takes text - so a
    // phone with 150 MB free must still be able to save a note. A capture that does not fit is the
    // held state, and the case above pins that.
    const needed = JSON.stringify(item()).length
    const d = device(needed + 10)
    const store = createOutboxStore(
      backend(() => true),
      d.env,
    )
    await store.put(item())
    expect(store.isHeld('c1')).toBe(false)
    expect(await store.list()).toHaveLength(1)
  })
})
