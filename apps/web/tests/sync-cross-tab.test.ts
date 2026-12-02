/**
 * Two tabs, one queue (PGS-1222, "shared by tabs"): a tab adopts what another tab stored instead of
 * letting its own next save overwrite that work. A payload that will not read is quarantined here
 * too, so another tab's corruption is never turned into an empty queue.
 */
import { afterEach, describe, expect, it, vi } from 'vitest'

const RAW = '{"nextSeq":3,"changes":[{"seq":1,"pageId":"page-1","body":"half-writ'

function fakeStorage(initial: Record<string, string> = {}) {
  const map = new Map(Object.entries(initial))
  return {
    map,
    getItem: (key: string) => (map.has(key) ? (map.get(key) as string) : null),
    setItem: (key: string, value: string) => {
      map.set(key, value)
    },
    removeItem: (key: string) => {
      map.delete(key)
    },
  }
}

type Handler = (event: { key: string | null; newValue: string | null }) => void

const loadWith = async (initial: Record<string, string> = {}, withListener = true) => {
  const storage = fakeStorage(initial)
  const handlers = new Map<string, Handler>()
  const win: Record<string, unknown> = { localStorage: storage }
  if (withListener) {
    win.addEventListener = (type: string, fn: Handler) => {
      handlers.set(type, fn)
    }
  }
  vi.stubGlobal('window', win)
  vi.resetModules()
  const mod = await import('@/lib/sync-state')
  return { storage, handlers, mod }
}

const fire = (handlers: Map<string, Handler>, key: string | null, newValue: string | null) => {
  const fn = handlers.get('storage')
  expect(fn, 'a storage listener is registered').toBeTypeOf('function')
  fn!({ key, newValue })
}

afterEach(() => {
  vi.unstubAllGlobals()
  vi.resetModules()
})

describe('a queue written by another tab', () => {
  it('is adopted rather than kept as a second copy', async () => {
    const { handlers, mod } = await loadWith()
    const stored = JSON.stringify({
      version: 1,
      queue: {
        nextSeq: 3,
        changes: [
          { seq: 1, pageId: 'page-1', body: 'one' },
          { seq: 2, pageId: 'page-1', body: 'two' },
        ],
        rejected: [],
      },
    })
    fire(handlers, 'lh.sync.store', stored)
    expect(mod.syncSnapshot(1000).pending).toBe(2)
  })

  it('is not rewritten by the adopting tab', async () => {
    const { storage, handlers, mod } = await loadWith()
    const stored = JSON.stringify({
      version: 1,
      queue: { nextSeq: 2, changes: [{ seq: 1, pageId: 'page-1', body: 'one' }], rejected: [] },
    })
    fire(handlers, 'lh.sync.store', stored)
    expect(storage.map.get('lh.sync.store')).toBeUndefined()
    expect(mod.syncSnapshot(1000).pending).toBe(1)
  })

  it('leaves an unreadable payload quarantined and keeps the queue this tab holds', async () => {
    const { storage, handlers, mod } = await loadWith()
    mod.queueEdit('page-1', 'mine', 1000)
    fire(handlers, 'lh.sync.store', RAW)
    expect(storage.map.get('lh.sync.store.quarantine')).toBe(RAW)
    expect(mod.syncSnapshot(1000).pending).toBe(1)
    expect(mod.syncSnapshot(1000).unreadable?.reason).toBe('unreadable')
  })

  it('ignores a write to another key', async () => {
    const { storage, handlers, mod } = await loadWith()
    fire(handlers, 'lh.other', RAW)
    expect(storage.map.get('lh.sync.store.quarantine')).toBeUndefined()
    expect(mod.syncSnapshot(1000).unreadable).toBeNull()
  })

  it('loads where the window has no event listener at all', async () => {
    const { mod } = await loadWith({}, false)
    expect(mod.syncSnapshot(1000).indicator).toBe('saved')
  })
})
