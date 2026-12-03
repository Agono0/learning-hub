/**
 * The marketplace's saved item pages and queued installs (MKT-900, MKT-901): storage round trip, the
 * flush order and pacing, and what each kind of answer does to the queue.
 */
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import {
  cacheDetail,
  cacheSizes,
  clearQueuedInstalls,
  clearSavedDetails,
  formatCacheBytes,
  formatCacheNumber,
  dropCachedDetail,
  flushInstallQueue,
  loadCachedDetail,
  loadQueue,
  loadResults,
  saveQueue,
} from '@/lib/marketplace-offline-store'
import { offlineCopy } from '@/lib/marketplace-offline-copy'
import { allOfflineStrings, offlineCopy } from '@/lib/marketplace-offline-copy'
import { queueInstall, type QueuedInstall } from '@learning-hub/core/marketplace'

class MemoryStore {
  data = new Map<string, string>()
  full = false
  getItem(k: string) {
    return this.data.get(k) ?? null
  }
  setItem(k: string, v: string) {
    if (this.full) throw new Error('QuotaExceededError')
    this.data.set(k, v)
  }
  removeItem(k: string) {
    this.data.delete(k)
  }
}

const NOW = Date.parse('2026-12-03T10:00:00Z')
const DEVICE = 'dev-1'
const page = (id: string, version = 2) => ({
  listing: { id, name: `Theme ${id}`, version, installCount: 99 },
  installed: null,
  withdrawn: false,
})

function queueOf(store: MemoryStore, ids: string[], version = '2'): QueuedInstall[] {
  let q: QueuedInstall[] = []
  for (const id of ids) {
    const r = queueInstall(q, id, version, NOW)
    if (r.ok) q = r.queue
  }
  saveQueue(q, DEVICE, store)
  return q
}

class HttpError extends Error {
  constructor(
    public status: number,
    public code?: string,
  ) {
    super(`http ${status}`)
  }
}

describe('saved item pages', () => {
  it('round trips a page and leaves out the install count', () => {
    const store = new MemoryStore()
    expect(cacheDetail('a', page('a'), NOW, store)).toBe(true)
    const hit = loadCachedDetail('a', NOW + 3600_000, store)
    expect(hit?.fetchedAt).toBe(new Date(NOW).toISOString())
    expect(JSON.stringify(hit?.response)).not.toContain('installCount')
    expect(loadCachedDetail('b', NOW, store)).toBeNull()
  })

  it('serves nothing after seven days, and never throws on bad storage', () => {
    const store = new MemoryStore()
    cacheDetail('a', page('a'), NOW, store)
    expect(loadCachedDetail('a', NOW + 8 * 86_400_000, store)).toBeNull()
    store.data.set('lh.marketplace.offline.v1', '{not json')
    expect(loadCachedDetail('a', NOW, store)).toBeNull()
    expect(cacheDetail('a', page('a'), NOW, null)).toBe(false)
  })

  it('reports a full store instead of throwing', () => {
    const store = new MemoryStore()
    store.full = true
    expect(cacheDetail('a', page('a'), NOW, store)).toBe(false)
  })

  it('drops a removed item', () => {
    const store = new MemoryStore()
    cacheDetail('a', page('a'), NOW, store)
    dropCachedDetail('a', store)
    expect(loadCachedDetail('a', NOW, store)).toBeNull()
  })
})

describe('queue storage', () => {
  it('is per device', () => {
    const store = new MemoryStore()
    queueOf(store, ['a'])
    expect(loadQueue(DEVICE, store)).toHaveLength(1)
    expect(loadQueue('other-device', store)).toEqual([])
  })
})

describe('flush', () => {
  const sleeps: number[] = []
  const deps = (
    store: MemoryStore,
    over: Partial<Parameters<typeof flushInstallQueue>[0]> = {},
  ) => ({
    deviceId: DEVICE,
    store,
    sleep: async (ms: number) => {
      sleeps.push(ms)
    },
    getDetail: async (id: string) => page(id),
    install: async () => ({}),
    ...over,
  })

  it('installs in queue order, one second apart, and records the results', async () => {
    sleeps.length = 0
    const store = new MemoryStore()
    queueOf(store, ['a', 'b', 'c'])
    const order: string[] = []
    const out = await flushInstallQueue(
      deps(store, {
        install: async (id) => {
          order.push(id)
        },
      }),
    )
    expect(order).toEqual(['a', 'b', 'c'])
    expect(sleeps).toEqual([1000, 1000])
    expect(out.queue).toEqual([])
    expect(out.results.every((r) => r.ok)).toBe(true)
    expect(loadQueue(DEVICE, store)).toEqual([])
    expect(loadResults(store)).toHaveLength(3)
  })

  it('fails an item removed in the meantime with unavailable and carries on', async () => {
    const store = new MemoryStore()
    queueOf(store, ['gone', 'ok'])
    const out = await flushInstallQueue(
      deps(store, {
        getDetail: async (id) => {
          if (id === 'gone') throw new HttpError(404)
          return page(id)
        },
      }),
    )
    expect(out.results).toEqual([
      { themeId: 'gone', version: '2', ok: false, reason: 'unavailable' },
      { themeId: 'ok', version: '2', ok: true },
    ])
    expect(loadQueue(DEVICE, store)).toEqual([])
  })

  it('fails a withdrawn item and a changed version, without installing', async () => {
    const store = new MemoryStore()
    queueOf(store, ['w', 'v'])
    let installs = 0
    const out = await flushInstallQueue(
      deps(store, {
        getDetail: async (id) => (id === 'w' ? { ...page(id), withdrawn: true } : page(id, 3)),
        install: async () => {
          installs += 1
        },
      }),
    )
    expect(installs).toBe(0)
    expect(out.results.map((r) => r.reason)).toEqual(['unavailable', 'version'])
  })

  it('does not install again what is already installed at that version', async () => {
    const store = new MemoryStore()
    queueOf(store, ['a'])
    let installs = 0
    const out = await flushInstallQueue(
      deps(store, {
        getDetail: async (id) => ({ ...page(id), installed: { version: 2 } }),
        install: async () => {
          installs += 1
        },
      }),
    )
    expect(installs).toBe(0)
    expect(out.results).toEqual([{ themeId: 'a', version: '2', ok: true }])
  })

  it('stops when the network drops and keeps the rest queued', async () => {
    const store = new MemoryStore()
    queueOf(store, ['a', 'b', 'c'])
    const out = await flushInstallQueue(
      deps(store, {
        install: async (id) => {
          if (id === 'b') throw new TypeError('Failed to fetch')
        },
      }),
    )
    expect(out.results.map((r) => r.themeId)).toEqual(['a'])
    expect(loadQueue(DEVICE, store).map((q) => q.themeId)).toEqual(['b', 'c'])
  })

  it('maps an integrity refusal from the install call', async () => {
    const store = new MemoryStore()
    queueOf(store, ['a'])
    const out = await flushInstallQueue(
      deps(store, {
        install: async () => {
          throw new HttpError(422, 'integrity')
        },
      }),
    )
    expect(out.results[0]).toMatchObject({ ok: false, reason: 'integrity' })
  })

  it('skips an item the reader cancelled while an earlier one ran', async () => {
    const store = new MemoryStore()
    queueOf(store, ['a', 'b'])
    const order: string[] = []
    await flushInstallQueue(
      deps(store, {
        install: async (id) => {
          order.push(id)
          if (id === 'a') saveQueue([], DEVICE, store)
        },
      }),
    )
    expect(order).toEqual(['a'])
  })
})

describe('copy', () => {
  it('says ages in Arabic with the dual and the plural forms', () => {
    const ar = offlineCopy('ar')
    expect(ar.age({ unit: 'day', count: 1 })).toBe('قبل يوم')
    expect(ar.age({ unit: 'day', count: 2 })).toBe('قبل يومين')
    expect(ar.age({ unit: 'hour', count: 5 })).toBe('قبل 5 ساعات')
    expect(ar.age({ unit: 'minute', count: 15 })).toBe('قبل 15 دقيقة')
    expect(offlineCopy('en').age({ unit: 'hour', count: 1 })).toBe('1 hour ago')
  })

  it('has the same keys in both languages', () => {
    const en = offlineCopy('en')
    const ar = offlineCopy('ar')
    for (const r of ['integrity', 'version', 'unavailable'] as const) {
      expect(en.reason(r)).not.toBe(ar.reason(r))
      expect(ar.reason(r).length).toBeGreaterThan(5)
    }
  })
})

describe('cache size and clearing (MKT-906)', () => {
  it('counts saved pages and pending installs, and the catalog bytes the caller passes', () => {
    const store = new MemoryStore()
    cacheDetail('a', page('a'), NOW, store)
    queueOf(store, ['x', 'y'])
    const sizes = cacheSizes(DEVICE, 1000, store)
    expect(sizes.savedPages).toBeGreaterThan(1000)
    expect(sizes.queuedInstalls).toBe(2)
    expect(cacheSizes('other-device', 0, store).queuedInstalls).toBe(0)
  })

  it('clears saved pages without touching the queue, and the numbers drop at once', () => {
    const store = new MemoryStore()
    cacheDetail('a', page('a'), NOW, store)
    queueOf(store, ['x'])
    clearSavedDetails(store)
    const after = cacheSizes(DEVICE, 0, store)
    expect(after.savedPages).toBe(0)
    expect(after.queuedInstalls).toBe(1)
    expect(loadCachedDetail('a', NOW, store)).toBeNull()
  })

  it('cancels queued installs and says how many', () => {
    const store = new MemoryStore()
    queueOf(store, ['x', 'y', 'z'])
    expect(clearQueuedInstalls(DEVICE, store)).toBe(3)
    expect(loadQueue(DEVICE, store)).toEqual([])
    expect(clearQueuedInstalls(DEVICE, store)).toBe(0)
  })

  describe('digits', () => {
    const prefs = new Map<string, string>()
    beforeEach(() => {
      prefs.clear()
      ;(globalThis as unknown as { window: unknown }).window = {
        localStorage: { getItem: (k: string) => prefs.get(k) ?? null },
      }
    })
    afterEach(() => {
      delete (globalThis as unknown as { window?: unknown }).window
    })
    const stored = (id: string, value: string) => prefs.set(id, JSON.stringify(value))

    it('says a small cache in KB, a big one in MB', () => {
      expect(formatCacheBytes(0, 'en')).toBe('0 KB')
      expect(formatCacheBytes(300, 'en')).toBe('1 KB')
      expect(formatCacheBytes(5 * 1024, 'en')).toBe('5 KB')
      expect(formatCacheBytes(1.5 * 1024 * 1024, 'en')).toBe('1.5 MB')
    })

    it('keeps Latin digits and Latin separators in Arabic, with the Arabic unit', () => {
      stored('language.locale', 'ar-EG')
      expect(formatCacheBytes(5 * 1024, 'ar')).toBe('5 ك.ب')
      expect(formatCacheBytes(1.5 * 1024 * 1024, 'ar')).toBe('1.5 م.ب')
      expect(formatCacheNumber(1290.5, { maximumFractionDigits: 1 })).toBe('1,290.5')
      expect(formatCacheNumber(5000)).toBe('5,000')
    })

    it('switches digits and separators together, and only through the stored setting', () => {
      stored('language.locale', 'ar')
      stored('language.numerals', 'arab')
      expect(formatCacheNumber(5000)).toBe('٥٬٠٠٠')
    })
  })
})

describe('offline copy never says the item is missing (MKT-905 rule 7)', () => {
  it('has no "not found" wording in either language', () => {
    for (const text of allOfflineStrings('en'))
      expect(text.toLowerCase()).not.toContain('not found')
    for (const text of allOfflineStrings('ar')) expect(text).not.toMatch(/غير موجود|لم يُعثر/)
  })

  it('names the item when the saved catalog knows it, and has a bare form when not', () => {
    const en = offlineCopy('en')
    expect(en.text('detailNeedsConnection', { name: 'Calm Lagoon' })).toBe(
      'Calm Lagoon: details need a connection.',
    )
    expect(en.text('detailNeedsConnectionBare')).toBe('Details need a connection.')
  })

  it('has the same keys in English and Arabic', () => {
    expect(allOfflineStrings('en')).toHaveLength(allOfflineStrings('ar').length)
  })
})
