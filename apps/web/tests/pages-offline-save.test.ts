/**
 * A write that never reached the server (PWS-004 rule 3): the page save path tells the store the
 * network is down, so the bar says offline rather than a generic error, and the queue and any
 * quarantined payload are left exactly as they were.
 */
import { afterEach, describe, expect, it, vi } from 'vitest'
import { throwForStatus } from '@/lib/transport'

/** The error a call throws, so a test can feed the real one to the store. */
function thrownBy(run: () => void): unknown {
  try {
    run()
  } catch (err) {
    return err
  }
  throw new Error('expected the call to throw')
}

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

const loadWith = async (initial: Record<string, string> = {}) => {
  const storage = fakeStorage(initial)
  vi.stubGlobal('window', { localStorage: storage })
  vi.resetModules()
  const mod = await import('@/lib/sync-state')
  return { storage, mod }
}

afterEach(() => {
  vi.unstubAllGlobals()
  vi.resetModules()
})

describe('a failed page write', () => {
  it('treats a thrown fetch error as the offline state, not a generic error', async () => {
    const { mod } = await loadWith()
    mod.noteSaveFailure(new TypeError('Failed to fetch'), 1000)
    mod.noteSaveFailure(new TypeError('Failed to fetch'), 2000)
    expect(mod.syncSnapshot(2000).indicator).toBe('offline')
  })

  it('treats the worker offline answer as the same state', async () => {
    const { mod } = await loadWith()
    // The object a page actually sees: the transport turns the worker's 503 into a HubApiError, so
    // the status and the worker's marker sit on the error itself and there is no `body` field.
    const err = thrownBy(() => throwForStatus(503, JSON.stringify({ ok: false, error: 'offline' })))
    mod.noteSaveFailure(err, 1000)
    mod.noteSaveFailure(err, 2000)
    expect(mod.syncSnapshot(2000).indicator).toBe('offline')
  })

  it('reads the documented response object too, for a caller holding the parsed body', async () => {
    const { mod } = await loadWith()
    const response = { status: 503, body: { ok: false, error: 'offline' } }
    mod.noteSaveFailure(response, 1000)
    mod.noteSaveFailure(response, 2000)
    expect(mod.syncSnapshot(2000).indicator).toBe('offline')
  })

  it('does not call a server answer offline', async () => {
    const { mod } = await loadWith()
    mod.noteSaveFailure(new Error('409 conflict'), 1000)
    mod.noteSaveFailure(new Error('409 conflict'), 2000)
    expect(mod.syncSnapshot(2000).indicator).not.toBe('offline')
  })

  it('keeps the queued change when the write fails offline', async () => {
    const { mod } = await loadWith()
    mod.queueEdit('page-1', 'draft', 1000)
    mod.noteSaveFailure(new TypeError('Failed to fetch'), 2000)
    expect(mod.syncSnapshot(2000).pending).toBe(1)
  })

  it('leaves an unreadable stored payload quarantined and still announced', async () => {
    const { storage, mod } = await loadWith({ 'lh.sync.store': RAW })
    mod.noteSaveFailure(new TypeError('Failed to fetch'), 2000)
    expect(storage.map.get('lh.sync.store.quarantine')).toBe(RAW)
    expect(storage.map.get('lh.sync.store')).toBe(RAW)
    expect(mod.syncSnapshot(2000).unreadable?.reason).toBe('unreadable')
  })
})
