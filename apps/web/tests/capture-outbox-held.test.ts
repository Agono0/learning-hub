import { describe, expect, it } from 'vitest'
import type { OutboxItem } from '@learning-hub/core/capture'
import { createOutboxStore } from '@/lib/capture-outbox-store'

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
