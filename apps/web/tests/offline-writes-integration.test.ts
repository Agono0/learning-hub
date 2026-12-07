import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

/**
 * The seam that decides whether a user's write is saved, queued or lost.
 *
 * These go through the real transport and the real queue with a stubbed network, because
 * the interesting failures are exactly the ones a mocked transport would hide: a fetch
 * that rejects, a server that answers 4xx, and the flush that follows.
 */
const realFetch = globalThis.fetch

function fakeLocalStorage() {
  const map = new Map<string, string>()
  return {
    getItem: (key: string) => map.get(key) ?? null,
    setItem: (key: string, value: string) => {
      map.set(key, value)
    },
    removeItem: (key: string) => {
      map.delete(key)
    },
    clear: () => map.clear(),
    key: (i: number) => [...map.keys()][i] ?? null,
    get length() {
      return map.size
    },
  }
}

let localStorageShim: ReturnType<typeof fakeLocalStorage>

beforeEach(() => {
  localStorageShim = fakeLocalStorage()
  // The queue reads window.localStorage and the transport subscribes to window events at
  // import time, so the fake needs the parts both of them touch and nothing more.
  ;(globalThis as { window?: unknown }).window = {
    localStorage: localStorageShim,
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => true,
    navigator: { onLine: true },
  }
})

afterEach(() => {
  globalThis.fetch = realFetch
  delete (globalThis as { window?: unknown }).window
  vi.resetModules()
})

async function load() {
  const queue = await import('@/lib/offline-queue')
  const writes = await import('@/lib/offline-writes')
  return { queue, writes }
}

describe('sendOrQueue', () => {
  it('returns the result when the write goes through', async () => {
    globalThis.fetch = vi.fn(
      async () => new Response(JSON.stringify({ ok: true }), { status: 200 }),
    ) as never
    const { queue, writes } = await load()
    const outcome = await writes.sendOrQueue<{ ok: boolean }>('/api/cards', 'POST', { front: 'q' })
    expect(outcome.queued).toBe(false)
    if (outcome.queued) throw new Error('expected the write to go through')
    expect(outcome.result).toEqual({ ok: true })
    expect(queue.loadQueue()).toHaveLength(0)
  })

  it('queues the write when the server cannot be reached, and keeps its label', async () => {
    globalThis.fetch = vi.fn(async () => {
      throw new TypeError('Failed to fetch')
    }) as never
    const { queue, writes } = await load()
    const outcome = await writes.sendOrQueue('/api/cards', 'POST', { front: 'q' }, 'saved card')
    expect(outcome.queued).toBe(true)
    const queued = queue.loadQueue()
    expect(queued).toHaveLength(1)
    expect(queued[0]).toMatchObject({ path: '/api/cards', method: 'POST', label: 'saved card' })
  })

  it('tells the caller which entries the caps pushed out to make room', async () => {
    // The one moment the queue's promise matters is the moment it is under pressure: the newest
    // edit is kept and the oldest is discarded, so a caller that only hears "queued" is telling
    // the person their older edit is on its way when it is gone (#5036).
    globalThis.fetch = vi.fn(async () => {
      throw new TypeError('Failed to fetch')
    }) as never
    const { queue, writes } = await load()
    for (let i = 0; i < queue.MAX_QUEUED_WRITES; i++) {
      await writes.sendOrQueue('/api/cards', 'POST', { i }, `write ${i}`)
    }
    expect(queue.loadQueue()).toHaveLength(queue.MAX_QUEUED_WRITES)

    const outcome = await writes.sendOrQueue('/api/cards', 'POST', { i: 'newest' }, 'newest write')
    if (!outcome.queued) throw new Error('expected the write to be queued')
    expect(outcome.dropped).toHaveLength(1)
    expect(outcome.dropped[0]).toMatchObject({ label: 'write 0' })
    expect(outcome.entry.label).toBe('newest write')
    expect(queue.loadQueue()).toHaveLength(queue.MAX_QUEUED_WRITES)
    expect(queue.loadQueue()[0]).toMatchObject({ label: 'write 1' })
  })

  it('reports nothing dropped when the queue has room', async () => {
    globalThis.fetch = vi.fn(async () => {
      throw new TypeError('Failed to fetch')
    }) as never
    const { writes } = await load()
    const outcome = await writes.sendOrQueue('/api/cards', 'POST', { front: 'q' }, 'saved card')
    if (!outcome.queued) throw new Error('expected the write to be queued')
    expect(outcome.dropped).toEqual([])
  })

  it('rethrows a refusal instead of queueing it, because the server already decided', async () => {
    globalThis.fetch = vi.fn(
      async () =>
        new Response(JSON.stringify({ error: 'invalid', detail: 'front is required' }), {
          status: 422,
          headers: { 'content-type': 'application/json' },
        }),
    ) as never
    const { queue, writes } = await load()
    await expect(writes.sendOrQueue('/api/cards', 'POST', {})).rejects.toThrow()
    expect(queue.loadQueue()).toHaveLength(0)
  })

  it('does not queue a write the caller cancelled', async () => {
    globalThis.fetch = vi.fn(async () => {
      throw new DOMException('Aborted', 'AbortError')
    }) as never
    const { queue, writes } = await load()
    await expect(writes.sendOrQueue('/api/cards', 'POST', { front: 'q' })).rejects.toThrow()
    expect(queue.loadQueue()).toHaveLength(0)
  })
})

describe('flushQueuedWrites', () => {
  it('replays what was queued and empties the queue', async () => {
    globalThis.fetch = vi.fn(async () => {
      throw new TypeError('Failed to fetch')
    }) as never
    const { queue, writes } = await load()
    await writes.sendOrQueue('/api/cards', 'POST', { front: 'q' })
    expect(queue.loadQueue()).toHaveLength(1)

    const sent: string[] = []
    globalThis.fetch = vi.fn(async (url: string) => {
      sent.push(String(url))
      return new Response(JSON.stringify({ ok: true }), { status: 200 })
    }) as never
    const result = await writes.flushQueuedWrites()
    expect(result.sent).toBe(1)
    expect(sent[0]).toContain('/api/cards')
    expect(queue.loadQueue()).toHaveLength(0)
  })

  it('keeps everything queued when the server is still unreachable', async () => {
    globalThis.fetch = vi.fn(async () => {
      throw new TypeError('Failed to fetch')
    }) as never
    const { queue, writes } = await load()
    await writes.sendOrQueue('/api/a', 'POST', { a: 1 })
    await writes.sendOrQueue('/api/b', 'POST', { b: 2 })
    const result = await writes.flushQueuedWrites()
    expect(result.sent).toBe(0)
    expect(result.remaining).toBe(2)
    expect(queue.loadQueue()).toHaveLength(2)
  })
})
