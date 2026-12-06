/**
 * A queued write can push an older one out of the queue: the caps drop the oldest entry once the
 * count or the bytes pass their limit (`offline-queue.ts`). The bridge has to hand that loss back
 * to its caller, because the caller is the only place the person is told anything - it shows
 * "the page is kept on this device" at that moment, and it must be able to say what was dropped.
 */
import { afterEach, describe, expect, it, vi } from 'vitest'

const T0 = 1_700_000_000_000

function memoryStorage() {
  const map = new Map<string, string>()
  return {
    map,
    getItem: (key: string) => map.get(key) ?? null,
    setItem: (key: string, value: string) => {
      map.set(key, value)
    },
    removeItem: (key: string) => {
      map.delete(key)
    },
  }
}

async function load(storage: ReturnType<typeof memoryStorage>) {
  vi.stubGlobal('window', {
    localStorage: storage,
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => true,
  })
  vi.resetModules()
  const queue = await import('@/lib/offline-queue')
  const writes = await import('@/lib/offline-writes')
  return { queue, writes }
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('a queued write that pushes older ones out', () => {
  it('reports the dropped entries to the caller', async () => {
    const storage = memoryStorage()
    const { queue, writes } = await load(storage)

    // Fill the queue to its cap with writes that are all distinct.
    for (let i = 0; i < queue.MAX_QUEUED_WRITES; i += 1) {
      queue.enqueueWrite({ path: `/api/pages/${i}`, method: 'PATCH', body: { i } }, storage, T0 + i)
    }
    expect(queue.loadQueue(storage)).toHaveLength(queue.MAX_QUEUED_WRITES)

    const outcome = await writes.sendOrQueue<unknown>(
      '/api/pages/overflow',
      'PATCH',
      { body: 'one more' },
      'page:overflow',
      () => Promise.reject(new TypeError('Failed to fetch')),
    )

    expect(outcome.queued).toBe(true)
    if (!outcome.queued) return
    expect(outcome.dropped).toHaveLength(1)
    expect(outcome.dropped[0]!.path).toBe('/api/pages/0')
    expect(outcome.entry.path).toBe('/api/pages/overflow')
    // The queue stayed at its cap: the oldest left, the newest is in.
    const kept = queue.loadQueue(storage)
    expect(kept).toHaveLength(queue.MAX_QUEUED_WRITES)
    expect(kept.some((entry) => entry.path === '/api/pages/0')).toBe(false)
  })

  it('reports nothing dropped when there was room', async () => {
    const storage = memoryStorage()
    const { writes } = await load(storage)

    const outcome = await writes.sendOrQueue<unknown>(
      '/api/pages/1',
      'PATCH',
      { body: 'x' },
      'page:1',
      () => Promise.reject(new TypeError('Failed to fetch')),
    )

    expect(outcome.queued).toBe(true)
    if (!outcome.queued) return
    expect(outcome.dropped).toEqual([])
  })
})
