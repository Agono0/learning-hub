import { describe, expect, it } from 'vitest'
import type { OutboxItem } from '@learning-hub/core/capture'
import { createDurableOutboxStore, type StorageEnv } from '@/lib/capture-outbox-store'
import type { OutboxRowBackend, StoredHeldRow } from '@/lib/capture-outbox-idb'

/**
 * CAP-1: a held capture survives a reload.
 *
 * The held row used to live in a Map, so a capture the device refused was gone the moment the page
 * reloaded: the person had seen "held, the copy on screen is the only copy" and then lost it too.
 * The device keeps the row now, and a second store over the same device finds it. These cases pin
 * the hand-over, the retry that clears it, and the fallback for a backend that cannot keep rows.
 */
function item(clientId = 'c1'): OutboxItem {
  return {
    clientId,
    accountId: 'local',
    path: '/api/hud/capture',
    body: { text: 'a capture the device refused' },
    queuedAt: 1,
    tries: 0,
    state: 'waiting',
  }
}

/** A device: the queue rows and the held rows, both kept where the next page can read them. */
function device() {
  let rows: OutboxItem[] = []
  const kept = new Map<string, StoredHeldRow>()
  const backend: OutboxRowBackend = {
    async list() {
      return rows
    },
    async put(row) {
      rows = [...rows.filter((r) => r.clientId !== row.clientId), row]
      return true
    },
    async remove(clientId) {
      rows = rows.filter((r) => r.clientId !== clientId)
    },
    async listHeld() {
      return [...kept.values()]
    },
    async putHeld(row) {
      kept.set(row.clientId, row)
    },
    async removeHeld(clientId) {
      kept.delete(clientId)
    },
  }
  return { backend, kept, rows: () => rows }
}

/** A full device: the guard refuses the row, so it is held. */
const full: StorageEnv = {
  freeBytes: async () => 0,
  cacheBytes: async () => 0,
  clearCaches: async () => 0,
}
/** A device with room again. */
const roomy: StorageEnv = {
  freeBytes: async () => 512 * 1024 * 1024,
  cacheBytes: async () => 0,
  clearCaches: async () => 0,
}

describe('capture outbox: a held capture survives a reload (CAP-1)', () => {
  it('keeps the held row on the device, so the next page still says held', async () => {
    const d = device()
    const first = createDurableOutboxStore(d.backend, full)
    await first.put(item())
    expect(first.isHeld('c1')).toBe(true)
    expect(d.kept.size).toBe(1)

    // A reload: a new store over the same device, with nothing in memory.
    const second = createDurableOutboxStore(d.backend, full)
    await second.whenHeldReady()
    expect(second.isHeld('c1')).toBe(true)
    expect(second.held()[0]).toMatchObject({
      state: 'blocked_storage',
      textKept: true,
      item: { clientId: 'c1' },
    })
    expect(second.held()[0]?.item.body).toEqual({ text: 'a capture the device refused' })
  })

  it('retries a row kept from an earlier page and clears it once the row is stored', async () => {
    const d = device()
    const first = createDurableOutboxStore(d.backend, full)
    await first.put(item())
    expect(d.rows()).toHaveLength(0)

    const second = createDurableOutboxStore(d.backend, roomy)
    await second.whenHeldReady()
    expect(await second.retryHeld('c1', { manual: true })).toBe(true)
    expect(second.isHeld('c1')).toBe(false)
    expect(d.kept.size).toBe(0)
    expect(d.rows()).toHaveLength(1)
  })

  it('sends a kept row on the ordinary drain pass, without a person pressing retry', async () => {
    const d = device()
    const first = createDurableOutboxStore(d.backend, full)
    await first.put(item())

    const second = createDurableOutboxStore(d.backend, roomy)
    expect(await second.retryAllHeld()).toBe(1)
    expect(d.rows()).toHaveLength(1)
    expect(d.kept.size).toBe(0)
  })

  it('tells the surface when the kept rows arrive', async () => {
    const d = device()
    const first = createDurableOutboxStore(d.backend, full)
    await first.put(item())

    const second = createDurableOutboxStore(d.backend, full)
    let told = 0
    second.onHeldChange(() => {
      told += 1
    })
    await second.whenHeldReady()
    expect(told).toBe(1)
    // A held row made on this page tells it too, so the panel updates without a reload.
    await second.put(item('c2'))
    expect(told).toBe(2)
  })

  it('keeps a held row in memory only when the device cannot keep rows at all', async () => {
    let stored: OutboxItem[] = []
    const plain = {
      read: () => stored,
      write: (items: OutboxItem[]) => {
        stored = items
        return false
      },
    }
    const store = createDurableOutboxStore(
      {
        async list() {
          return plain.read()
        },
        async put(row) {
          return plain.write([row])
        },
        async remove() {
          stored = []
        },
      },
      full,
    )
    await store.put(item())
    expect(store.isHeld('c1')).toBe(true)
    await store.whenHeldReady()
    expect(store.held()).toHaveLength(1)
  })
})
