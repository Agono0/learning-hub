import { afterEach, describe, expect, it } from 'vitest'
import {
  MAX_QUEUE_AGE_MS,
  OFFLINE_QUEUE_KEY,
  enqueueWrite,
  flushQueue,
  loadQueue,
  type QueueStorage,
} from '@/lib/offline-queue'
import { QUEUED_WRITE_TIMEOUT_MS } from '@/lib/offline-writes'
import { DEFAULT_REQUEST_TIMEOUT_MS, HubApiError } from '@/lib/transport'

/**
 * What a flush costs when the server is still dead.
 *
 * The flush runs when the app believes the server is back. When that belief is wrong, the
 * first entry must give up quickly and the rest must stay in order, untouched. A flush
 * that spends the full request deadline on every entry turns "send now" into a button
 * that hangs, and a flush that skips past a failure reorders the user's edits.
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

afterEach(() => {
  // Nothing global to reset: every test builds its own storage.
})

function queueOf(n: number, storage: QueueStorage) {
  for (let i = 0; i < n; i++) {
    enqueueWrite(
      { path: `/api/decks/${i}`, method: 'PATCH', body: { i }, label: `edit ${i}` },
      storage,
      T0 + i,
    )
  }
  return loadQueue(storage)
}

describe('a flush that hits a dead server', () => {
  it('stops at the first entry and keeps the rest in order', async () => {
    const storage = memoryStorage()
    const entries = queueOf(5, storage)
    const attempted: string[] = []
    const result = await flushQueue(
      async (entry) => {
        attempted.push(entry.path)
        throw new HubApiError(0, 'request timed out', undefined, 'timeout')
      },
      storage,
      T0 + 10,
    )
    expect(attempted).toEqual([entries[0]!.path])
    expect(result.sent).toBe(0)
    expect(result.remaining).toBe(5)
    expect(loadQueue(storage).map((e) => e.path)).toEqual(entries.map((e) => e.path))
  })

  it('counts a timeout as unreachable, not as a refusal to drop', async () => {
    const storage = memoryStorage()
    queueOf(2, storage)
    const result = await flushQueue(
      async () => {
        throw new HubApiError(0, 'request timed out', undefined, 'timeout')
      },
      storage,
      T0 + 10,
    )
    expect(result.rejected).toEqual([])
  })

  it('still drops a 4xx and moves on to the next entry', async () => {
    const storage = memoryStorage()
    queueOf(2, storage)
    let calls = 0
    const result = await flushQueue(
      async () => {
        calls++
        if (calls === 1) throw new HubApiError(422, 'invalid', undefined, 'invalid')
        return { ok: true }
      },
      storage,
      T0 + 10,
    )
    expect(result.rejected).toHaveLength(1)
    expect(result.sent).toBe(1)
    expect(result.remaining).toBe(0)
  })

  it('drops an entry past the age limit instead of replaying it', async () => {
    const storage = memoryStorage()
    queueOf(2, storage)
    const result = await flushQueue(
      async () => ({ ok: true }),
      storage,
      T0 + MAX_QUEUE_AGE_MS + 10_000,
    )
    expect(result.expired).toHaveLength(2)
    expect(result.sent).toBe(0)
    expect(storage.getItem(OFFLINE_QUEUE_KEY)).toBe('[]')
  })
})

describe('the bounded flush deadline', () => {
  it('is shorter than the transport default, so a dead server cannot hold the button for 30 s', () => {
    expect(QUEUED_WRITE_TIMEOUT_MS).toBeLessThan(DEFAULT_REQUEST_TIMEOUT_MS)
  })

  it('is still generous enough for a real write on a slow network', () => {
    expect(QUEUED_WRITE_TIMEOUT_MS).toBeGreaterThanOrEqual(5_000)
  })
})
