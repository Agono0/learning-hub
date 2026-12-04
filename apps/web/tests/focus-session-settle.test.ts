/**
 * A focus block's minutes only reach the server through one PATCH when the timer settles.
 * That write used to sit in a `catch {}`: ending a session while the server was
 * unreachable dropped the minutes and still showed a completion toast. These pin what
 * happens to the write in each case the server can answer with.
 */
import { afterEach, describe, expect, it, vi } from 'vitest'
import { settleFocusSession } from '@/lib/focus-session-settle'
import { enqueueWrite, loadQueue, type QueueStorage } from '@/lib/offline-queue'
import { bannerMessage } from '@/lib/reachability'
import { HubApiError } from '@/lib/transport'
import { flushQueuedWrites } from '@/lib/offline-writes'

function fakeStorage(): QueueStorage & { dump: () => Record<string, string> } {
  const map = new Map<string, string>()
  return {
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => void map.set(key, value),
    removeItem: (key) => void map.delete(key),
    dump: () => Object.fromEntries(map),
  }
}

/** The queue and the reachability events both assume a browser window. */
function withBrowser(): QueueStorage & { dump: () => Record<string, string> } {
  const storage = fakeStorage()
  vi.stubGlobal('window', { localStorage: storage, dispatchEvent: () => true })
  return storage
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('settling a focus session', () => {
  it('skips a session that never got a server id', async () => {
    let sent = 0
    const settlement = await settleFocusSession({
      sessionId: null,
      actualMinutes: 25,
      completed: true,
      send: async () => {
        sent++
      },
    })
    expect(settlement).toBe('skipped')
    expect(sent).toBe(0)
  })

  it('sends the minutes actually spent', async () => {
    const bodies: unknown[] = []
    const settlement = await settleFocusSession({
      sessionId: 7,
      actualMinutes: 42,
      completed: true,
      send: async (path, method, body) => {
        expect(path).toBe('/api/focus/7')
        expect(method).toBe('PATCH')
        bodies.push(body)
      },
    })
    expect(settlement).toBe('sent')
    expect(bodies).toEqual([{ actualMinutes: 42, leaks: 0, completed: true }])
  })

  it('keeps the write when the server cannot be reached', async () => {
    const storage = withBrowser()
    const settlement = await settleFocusSession({
      sessionId: 7,
      actualMinutes: 25,
      completed: true,
      send: async () => {
        throw new TypeError('Failed to fetch')
      },
    })
    expect(settlement).toBe('queued')
    const queued = loadQueue(storage)
    expect(queued).toHaveLength(1)
    expect(queued[0]?.path).toBe('/api/focus/7')
    expect(queued[0]?.method).toBe('PATCH')
    expect(queued[0]?.body).toEqual({ actualMinutes: 25, leaks: 0, completed: true })
    expect(queued[0]?.label).toBe('focus session')
  })

  it('keeps a stopped session as an unfinished one', async () => {
    const storage = withBrowser()
    const settlement = await settleFocusSession({
      sessionId: 9,
      actualMinutes: 12,
      completed: false,
      send: async () => {
        throw new TypeError('Failed to fetch')
      },
    })
    expect(settlement).toBe('queued')
    expect(loadQueue(storage)[0]?.body).toEqual({
      actualMinutes: 12,
      leaks: 0,
      completed: false,
    })
  })

  it('does not queue a write the server refused', async () => {
    const storage = withBrowser()
    const settlement = await settleFocusSession({
      sessionId: 7,
      actualMinutes: 25,
      completed: true,
      send: async () => {
        throw new HubApiError(404, 'focus session not found')
      },
    })
    expect(settlement).toBe('refused')
    expect(loadQueue(storage)).toHaveLength(0)
  })

  it('reports a failure that is neither an answer nor a dead server, and queues nothing', async () => {
    const storage = withBrowser()
    const settlement = await settleFocusSession({
      sessionId: 7,
      actualMinutes: 25,
      completed: true,
      send: async () => {
        throw new Error('timer state is corrupt')
      },
    })
    expect(settlement).toBe('failed')
    expect(loadQueue(storage)).toHaveLength(0)
  })
})

describe('what the person sees while the settlement is queued', () => {
  it('shows the queued settlement as waiting, never as sent', async () => {
    const storage = withBrowser()
    const settlement = await settleFocusSession({
      sessionId: 7,
      actualMinutes: 25,
      completed: true,
      send: async () => {
        throw new TypeError('Failed to fetch')
      },
    })
    expect(settlement).toBe('queued')
    const pending = loadQueue(storage).length
    // The always-mounted banner is the surface: same count, same wording, one change.
    expect(bannerMessage('unreachable', pending)).toEqual({
      key: 'reachabilityBanner.unreachable.waiting',
      count: 1,
    })
    expect(bannerMessage('online', pending)).toEqual({
      key: 'reachabilityBanner.sending',
      count: 1,
    })
    expect(bannerMessage('online', 0)).toBeNull()
  })
})

describe('two screens flushing at once', () => {
  it('sends a waiting change once, and gives both callers the same result', async () => {
    const storage = withBrowser()
    // A queued write is dropped past its age limit, so this one is fresh.
    enqueueWrite({ path: '/api/cards/1', method: 'PATCH', body: { a: 1 } }, storage, Date.now())
    let calls = 0
    let release: () => void = () => {}
    const gate = new Promise<void>((resolve) => {
      release = resolve
    })
    const send = async () => {
      calls++
      await gate
    }

    const first = flushQueuedWrites(send)
    const second = flushQueuedWrites(send)
    release()
    const [a, b] = await Promise.all([first, second])

    expect(calls).toBe(1)
    expect(a.sent).toBe(1)
    expect(b.sent).toBe(1)
    expect(loadQueue(storage)).toHaveLength(0)
  })
})
