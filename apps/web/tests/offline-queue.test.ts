import { describe, expect, it } from 'vitest'
import { HubApiError } from '@/lib/transport'
import {
  MAX_QUEUED_WRITES,
  MAX_QUEUE_AGE_MS,
  type QueueStorage,
  type QueuedWrite,
  clearQueue,
  describeAge,
  enqueueWrite,
  flushQueue,
  loadQueue,
  pruneQueue,
  queueAge,
  removeWrite,
} from '@/lib/offline-queue'

/** In-memory storage so the queue is tested without a browser. */
function memoryStorage(): QueueStorage & { dump(): Record<string, string> } {
  const map = new Map<string, string>()
  return {
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => void map.set(key, value),
    removeItem: (key) => void map.delete(key),
    dump: () => Object.fromEntries(map),
  }
}

function seed(storage: QueueStorage, count: number, now = 1_000): QueuedWrite[] {
  let entries: QueuedWrite[] = []
  for (let i = 0; i < count; i++) {
    entries = enqueueWrite(
      { path: `/api/thing/${i}`, method: 'POST', body: { i }, label: `write ${i}` },
      storage,
      now + i,
    ).entries
  }
  return entries
}

describe('offline write queue', () => {
  it('persists what was enqueued, with its body intact', () => {
    const storage = memoryStorage()
    enqueueWrite(
      { path: '/api/cards', method: 'PUT', body: { deckId: 4 }, label: 'card' },
      storage,
      5,
    )
    const entries = loadQueue(storage)
    expect(entries).toHaveLength(1)
    expect(entries[0]?.path).toBe('/api/cards')
    expect(entries[0]?.body).toEqual({ deckId: 4 })
    expect(entries[0]?.attempts).toBe(0)
  })

  it('is bounded: the oldest entry is dropped when it is full', () => {
    const storage = memoryStorage()
    const allDropped: QueuedWrite[] = []
    let entries: QueuedWrite[] = []
    for (let i = 0; i < MAX_QUEUED_WRITES + 2; i++) {
      const result = enqueueWrite({ path: `/api/x/${i}`, method: 'POST' }, storage, 1_000 + i)
      entries = result.entries
      allDropped.push(...result.dropped)
    }
    expect(entries).toHaveLength(MAX_QUEUED_WRITES)
    expect(allDropped).toHaveLength(2)
    expect(entries[0]?.path).toBe('/api/x/2')
  })

  it('replays in order and empties the queue when the server answers', async () => {
    const storage = memoryStorage()
    seed(storage, 3)
    const sent: string[] = []
    const result = await flushQueue(
      async (entry) => {
        sent.push(entry.path)
      },
      storage,
      2_000,
    )
    expect(sent).toEqual(['/api/thing/0', '/api/thing/1', '/api/thing/2'])
    expect(result.sent).toBe(3)
    expect(result.remaining).toBe(0)
    expect(loadQueue(storage)).toHaveLength(0)
  })

  it('drops a write the server refuses permanently, and keeps going', async () => {
    const storage = memoryStorage()
    seed(storage, 3)
    const result = await flushQueue(
      async (entry) => {
        if (entry.path === '/api/thing/1') throw new HubApiError(422, 'invalid')
      },
      storage,
      2_000,
    )
    expect(result.sent).toBe(2)
    expect(result.rejected.map((e) => e.path)).toEqual(['/api/thing/1'])
    expect(result.remaining).toBe(0)
  })

  it('stops on an unreachable server and keeps the rest in order', async () => {
    const storage = memoryStorage()
    seed(storage, 3)
    const result = await flushQueue(
      async (entry) => {
        if (entry.path === '/api/thing/1') throw new TypeError('Failed to fetch')
      },
      storage,
      2_000,
    )
    expect(result.sent).toBe(1)
    expect(result.remaining).toBe(2)
    expect(loadQueue(storage).map((e) => e.path)).toEqual(['/api/thing/1', '/api/thing/2'])
  })

  it('ages out a write too old to replay instead of sending it blind', async () => {
    const storage = memoryStorage()
    seed(storage, 2, 1_000)
    // Both seeded entries are older than the age limit at `later`.
    const later = 1_000 + MAX_QUEUE_AGE_MS + 5
    expect(pruneQueue(storage, later)).toHaveLength(0)

    // The same age limit applies to a flush that has not been pruned yet: nothing is sent.
    const fresh = memoryStorage()
    seed(fresh, 2, 1_000)
    const result = await flushQueue(
      async () => {
        throw new Error('nothing should be sent')
      },
      fresh,
      later,
    )
    expect(result.sent).toBe(0)
    expect(result.expired).toHaveLength(2)
    expect(result.remaining).toBe(0)
  })

  it('removes one entry without touching the others', () => {
    const storage = memoryStorage()
    const entries = seed(storage, 3)
    const removed = removeWrite(entries[1]!.id, storage)
    expect(removed.map((e) => e.path)).toEqual(['/api/thing/0', '/api/thing/2'])
  })

  it('a corrupt queue reads as empty rather than throwing', () => {
    const storage = memoryStorage()
    storage.setItem('lh.offline-queue.v1', '{not json')
    expect(loadQueue(storage)).toEqual([])
  })

  it('clear empties it', () => {
    const storage = memoryStorage()
    seed(storage, 2)
    clearQueue(storage)
    expect(loadQueue(storage)).toEqual([])
  })

  it("describes a queued write's age in words the list can show", () => {
    const t0 = 1_000_000
    expect(describeAge(t0, t0 + 5_000)).toBe('just now')
    expect(describeAge(t0, t0 + 5 * 60_000)).toBe('5 min ago')
    expect(describeAge(t0, t0 + 3 * 3_600_000)).toBe('3 h ago')
    expect(describeAge(t0, t0 + 2 * 86_400_000)).toBe('2 d ago')
  })

  it('gives the age as a unit and a count, so the list can translate and pluralise it', () => {
    const t0 = 1_000_000
    expect(queueAge(t0, t0 + 5_000)).toEqual({ unit: 'now' })
    expect(queueAge(t0, t0 + 5 * 60_000)).toEqual({ unit: 'min', count: 5 })
    expect(queueAge(t0, t0 + 3 * 3_600_000)).toEqual({ unit: 'hour', count: 3 })
    expect(queueAge(t0, t0 + 2 * 86_400_000)).toEqual({ unit: 'day', count: 2 })
  })
})
