import { afterEach, describe, expect, it } from 'vitest'
import {
  MAX_QUEUE_AGE_MS,
  RETRY_BACKOFF_BASE_MS,
  RETRY_BACKOFF_CAP_MS,
  enqueueWrite,
  flushQueue,
  loadQueue,
  retryBackoffMs,
  type QueueStorage,
} from '@/lib/offline-queue'
import { HubApiError } from '@/lib/transport'

/**
 * A flapping connection must not make the app hammer the server with the same write.
 * These pin the backoff: a failed entry gets a next attempt time, an entry that is not
 * due stops the flush instead of being skipped, and the wait is capped.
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
  // Each test owns its storage.
})

function seed(n: number, storage: QueueStorage) {
  for (let i = 0; i < n; i++) {
    enqueueWrite({ path: `/api/cards/${i}`, method: 'PATCH', body: { i } }, storage, T0 + i)
  }
  return loadQueue(storage)
}

describe('retryBackoffMs', () => {
  it('starts at the base', () => {
    expect(retryBackoffMs(0)).toBe(RETRY_BACKOFF_BASE_MS)
  })

  it('doubles with each attempt', () => {
    expect(retryBackoffMs(1)).toBe(RETRY_BACKOFF_BASE_MS * 2)
    expect(retryBackoffMs(2)).toBe(RETRY_BACKOFF_BASE_MS * 4)
  })

  it('caps instead of growing without limit', () => {
    expect(retryBackoffMs(50)).toBe(RETRY_BACKOFF_CAP_MS)
  })

  it('never returns a negative or absurd wait for a negative attempt count', () => {
    expect(retryBackoffMs(-3)).toBe(RETRY_BACKOFF_BASE_MS)
  })
})

describe('a failed flush', () => {
  it('records the attempt and a next attempt time on the head', async () => {
    const storage = memoryStorage()
    seed(3, storage)
    await flushQueue(
      async () => {
        throw new HubApiError(0, 'request timed out', undefined, 'timeout')
      },
      storage,
      T0 + 10,
    )
    const queued = loadQueue(storage)
    expect(queued).toHaveLength(3)
    expect(queued[0]?.attempts).toBe(1)
    expect(queued[0]?.nextAttemptAt).toBe(T0 + 10 + RETRY_BACKOFF_BASE_MS)
    // The entries behind it are untouched: order is the contract.
    expect(queued[1]?.attempts).toBe(0)
    expect(queued[1]?.nextAttemptAt).toBeUndefined()
  })

  it('sends nothing while the head is not due', async () => {
    const storage = memoryStorage()
    seed(2, storage)
    await flushQueue(
      async () => {
        throw new HubApiError(0, 'request timed out', undefined, 'timeout')
      },
      storage,
      T0 + 10,
    )
    const attempted: string[] = []
    const result = await flushQueue(
      async (entry) => {
        attempted.push(entry.path)
        return { ok: true }
      },
      storage,
      T0 + 20,
    )
    expect(attempted).toEqual([])
    expect(result.sent).toBe(0)
    expect(result.remaining).toBe(2)
  })

  it('retries once the wait has passed, in order', async () => {
    const storage = memoryStorage()
    seed(2, storage)
    await flushQueue(
      async () => {
        throw new HubApiError(0, 'request timed out', undefined, 'timeout')
      },
      storage,
      T0 + 10,
    )
    const attempted: string[] = []
    const result = await flushQueue(
      async (entry) => {
        attempted.push(entry.path)
        return { ok: true }
      },
      storage,
      T0 + 10 + RETRY_BACKOFF_BASE_MS + 1,
    )
    expect(attempted).toHaveLength(2)
    expect(result.sent).toBe(2)
    expect(result.remaining).toBe(0)
  })

  it('does not back off an entry the server refused, because it is dropped instead', async () => {
    const storage = memoryStorage()
    seed(1, storage)
    const result = await flushQueue(
      async () => {
        throw new HubApiError(422, 'invalid', undefined, 'invalid')
      },
      storage,
      T0 + 10,
    )
    expect(result.rejected).toHaveLength(1)
    expect(loadQueue(storage)).toHaveLength(0)
  })

  it('keeps an expired entry out of the retry path entirely', async () => {
    const storage = memoryStorage()
    seed(1, storage)
    const result = await flushQueue(
      async () => {
        throw new HubApiError(0, 'request timed out', undefined, 'timeout')
      },
      storage,
      T0 + MAX_QUEUE_AGE_MS + 1,
    )
    expect(result.expired).toHaveLength(1)
    expect(loadQueue(storage)).toHaveLength(0)
  })
})
