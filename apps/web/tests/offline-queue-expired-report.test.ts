/**
 * What the queue drops because it is too old is reported, not swallowed (#5036).
 *
 * `flushQueue` has always dropped entries older than `MAX_QUEUE_AGE_MS` and returned them in its
 * result. The automatic flush threw that list away, so an edit made on a dead connection eight days
 * ago vanished from the list with nothing said anywhere. This pins the seam: the flush announces what
 * it dropped on the change notification every queue surface already listens to, and the entry is not
 * replayed on the way out.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

type Listener = (event: { type: string; detail?: unknown }) => void

/** A window with a working listener registry, because the report travels on a dispatched event. */
function fakeWindow() {
  const listeners = new Map<string, Set<Listener>>()
  const map = new Map<string, string>()
  return {
    localStorage: {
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
    },
    addEventListener: (type: string, listener: Listener) => {
      const set = listeners.get(type) ?? new Set<Listener>()
      set.add(listener)
      listeners.set(type, set)
    },
    removeEventListener: (type: string, listener: Listener) => {
      listeners.get(type)?.delete(listener)
    },
    dispatchEvent: (event: { type: string; detail?: unknown }) => {
      for (const listener of listeners.get(event.type) ?? []) listener(event)
      return true
    },
    navigator: { onLine: true },
  }
}

type FakeWindow = ReturnType<typeof fakeWindow>

const realFetch = globalThis.fetch
let win: FakeWindow

beforeEach(() => {
  win = fakeWindow()
  ;(globalThis as { window?: unknown }).window = win
  vi.resetModules()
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

describe('a flush that drops a write too old to replay', () => {
  it('hands the dropped entries to whoever is listening, and does not replay them', async () => {
    const { queue, writes } = await load()
    const old = Date.now() - queue.MAX_QUEUE_AGE_MS - 60_000
    queue.enqueueWrite(
      { path: '/api/pages/1', method: 'PATCH', body: { title: 'x' }, label: 'page:1' },
      win.localStorage,
      old,
    )
    expect(queue.loadQueue(win.localStorage)).toHaveLength(1)

    const reports: unknown[] = []
    const stop = queue.subscribeQueue((_entries, report) => {
      reports.push(report)
    })

    const sent: string[] = []
    const result = await writes.flushQueuedWrites(async (entry) => {
      sent.push(entry.path)
    })

    expect(sent).toEqual([])
    expect(result.expired).toHaveLength(1)
    expect(queue.loadQueue(win.localStorage)).toHaveLength(0)
    expect(reports.at(-1)).toMatchObject({ expired: [{ label: 'page:1' }] })
    stop()
  })

  it('reports nothing expired when everything in the queue is still young', async () => {
    const { queue, writes } = await load()
    queue.enqueueWrite(
      { path: '/api/pages/2', method: 'PATCH', body: { title: 'y' }, label: 'page:2' },
      win.localStorage,
    )

    const reports: unknown[] = []
    const stop = queue.subscribeQueue((_entries, report) => {
      reports.push(report)
    })

    const result = await writes.flushQueuedWrites(async () => undefined)

    expect(result.expired).toEqual([])
    expect(reports.at(-1)).toMatchObject({ expired: [] })
    stop()
  })
})
