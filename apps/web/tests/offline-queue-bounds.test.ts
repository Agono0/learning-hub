import { describe, expect, it } from 'vitest'
import {
  MAX_QUEUE_BYTES,
  MAX_QUEUED_WRITES,
  enqueueWrite,
  entryBytes,
  loadQueue,
  type QueueStorage,
} from '@/lib/offline-queue'

/**
 * The queue has to stay a queue of the user's work, not a log of every tap.
 *
 * Two rules do that: an identical write already waiting is not added again (a double-tap
 * on a dead network should not replay twice), and a few large bodies cannot fill storage
 * just because the entry count is under the limit.
 */
function memoryStorage(): QueueStorage {
  const map = new Map<string, string>()
  return {
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => {
      map.set(key, value)
    },
    removeItem: (key) => {
      map.delete(key)
    },
  }
}

const T0 = 1_700_000_000_000

describe('an identical write', () => {
  it('is not queued twice', () => {
    const storage = memoryStorage()
    enqueueWrite({ path: '/api/cards/1', method: 'PATCH', body: { front: 'q' } }, storage, T0)
    enqueueWrite({ path: '/api/cards/1', method: 'PATCH', body: { front: 'q' } }, storage, T0 + 5)
    expect(loadQueue(storage)).toHaveLength(1)
  })

  it('is queued when the body differs', () => {
    const storage = memoryStorage()
    enqueueWrite({ path: '/api/cards/1', method: 'PATCH', body: { front: 'q' } }, storage, T0)
    enqueueWrite({ path: '/api/cards/1', method: 'PATCH', body: { front: 'q2' } }, storage, T0 + 5)
    expect(loadQueue(storage)).toHaveLength(2)
  })

  it('is queued when the method differs', () => {
    const storage = memoryStorage()
    enqueueWrite({ path: '/api/cards/1', method: 'PATCH', body: { front: 'q' } }, storage, T0)
    enqueueWrite({ path: '/api/cards/1', method: 'PUT', body: { front: 'q' } }, storage, T0 + 5)
    expect(loadQueue(storage)).toHaveLength(2)
  })

  it('is queued when the path differs', () => {
    const storage = memoryStorage()
    enqueueWrite({ path: '/api/cards/1', method: 'PATCH', body: { front: 'q' } }, storage, T0)
    enqueueWrite({ path: '/api/cards/2', method: 'PATCH', body: { front: 'q' } }, storage, T0 + 5)
    expect(loadQueue(storage)).toHaveLength(2)
  })

  it('keeps the first entry, not the second, so its age is honest', () => {
    const storage = memoryStorage()
    enqueueWrite({ path: '/api/cards/1', method: 'PATCH', body: { front: 'q' } }, storage, T0)
    enqueueWrite({ path: '/api/cards/1', method: 'PATCH', body: { front: 'q' } }, storage, T0 + 5)
    expect(loadQueue(storage)[0]?.createdAt).toBe(T0)
  })
})

describe('the byte cap', () => {
  it('measures an entry as it will be stored', () => {
    const storage = memoryStorage()
    enqueueWrite({ path: '/api/cards/1', method: 'PATCH', body: { front: 'q' } }, storage, T0)
    const entry = loadQueue(storage)[0]!
    expect(entryBytes(entry)).toBeGreaterThan(0)
    expect(entryBytes(entry)).toBe(JSON.stringify(entry).length)
  })

  it('drops from the front when a few large bodies would blow storage', () => {
    const storage = memoryStorage()
    const big = 'x'.repeat(MAX_QUEUE_BYTES / 2)
    enqueueWrite({ path: '/api/a', method: 'POST', body: { big } }, storage, T0)
    enqueueWrite({ path: '/api/b', method: 'POST', body: { big } }, storage, T0 + 1)
    enqueueWrite({ path: '/api/c', method: 'POST', body: { big } }, storage, T0 + 2)
    const queued = loadQueue(storage)
    expect(queued.length).toBeLessThan(3)
    expect(queued[queued.length - 1]?.path).toBe('/api/c')
  })

  it('keeps the newest entry even when it alone is over the cap', () => {
    const storage = memoryStorage()
    const huge = 'x'.repeat(MAX_QUEUE_BYTES + 1000)
    enqueueWrite({ path: '/api/huge', method: 'POST', body: { huge } }, storage, T0)
    expect(loadQueue(storage)).toHaveLength(1)
  })

  it('still honours the entry cap', () => {
    const storage = memoryStorage()
    for (let i = 0; i < MAX_QUEUED_WRITES + 4; i++) {
      enqueueWrite({ path: `/api/cards/${i}`, method: 'PATCH', body: { i } }, storage, T0 + i)
    }
    expect(loadQueue(storage)).toHaveLength(MAX_QUEUED_WRITES)
  })
})
