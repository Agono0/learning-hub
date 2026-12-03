/**
 * The stored offline queue when it cannot be read (PGS-351 rule 6): the raw payload is kept aside
 * under its own key, never overwritten and never replaced by an empty queue, and the person sees a
 * notice that says the queued work could not be read rather than that nothing is queued.
 */
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { SyncStatusView } from '@/components/pages/SyncStatusBar'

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

const loadWith = async (initial: Record<string, string>) => {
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

describe('stored queue quarantine', () => {
  it('keeps an unreadable payload aside and does not replace it', async () => {
    const { storage, mod } = await loadWith({ 'lh.sync.store': RAW })
    expect(storage.map.get('lh.sync.store.quarantine')).toBe(RAW)
    expect(storage.map.get('lh.sync.store')).toBe(RAW)
    const snapshot = mod.syncSnapshot()
    expect(snapshot.unreadable).not.toBeNull()
    expect(snapshot.unreadable?.reason).toBe('unreadable')
  })

  it('treats a payload with an unknown version as unreadable, not as an empty queue', async () => {
    const raw = JSON.stringify({ version: 99, queue: { nextSeq: 1, changes: [], rejected: [] } })
    const { storage, mod } = await loadWith({ 'lh.sync.store': raw })
    expect(storage.map.get('lh.sync.store.quarantine')).toBe(raw)
    expect(mod.syncSnapshot().unreadable?.reason).toBe('unknown-version')
  })

  it('reads a versioned payload and shows no notice', async () => {
    const raw = JSON.stringify({
      version: 1,
      queue: {
        nextSeq: 2,
        changes: [{ seq: 1, pageId: 'page-1', body: 'b', bytes: 1 }],
        rejected: [],
      },
    })
    const { storage, mod } = await loadWith({ 'lh.sync.store': raw })
    expect(mod.syncSnapshot().pending).toBe(1)
    expect(mod.syncSnapshot().unreadable).toBeNull()
    expect(storage.map.get('lh.sync.store.quarantine')).toBeUndefined()
  })

  it('does not overwrite a quarantine that already exists', async () => {
    const first = '{"first":'
    const { storage } = await loadWith({
      'lh.sync.store': RAW,
      'lh.sync.store.quarantine': first,
    })
    expect(storage.map.get('lh.sync.store.quarantine')).toBe(first)
  })
})

describe('the notice', () => {
  it('renders the exact sentence a person reads', () => {
    const html = renderToStaticMarkup(
      React.createElement(SyncStatusView, {
        snapshot: {
          indicator: 'offline',
          politeness: 'polite',
          pending: 0,
          lastSavedAt: null,
          warning: 'none',
          rejected: [],
          unsent: null,
          unreadable: { at: 1, reason: 'unreadable' },
        },
        open: true,
        onToggle: () => {},
        onRetry: () => {},
        onDismissRejected: () => {},
      }),
    )
    expect(html).toContain(
      'Your queued changes could not be read. They are kept aside, not discarded, and nothing has been sent.',
    )
  })
})
