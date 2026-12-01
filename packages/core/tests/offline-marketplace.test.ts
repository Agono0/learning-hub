/** Offline browse cache, queued installs and package eviction (MKT-900..902). */
import { describe, expect, it } from 'vitest'
import {
  FLUSH_GAP_MS,
  MAX_PENDING_INSTALLS,
  OFFLINE_CACHE_MAX_BYTES,
  OFFLINE_DETAIL_PAGES,
  OFFLINE_MAX_AGE_MS,
  PACKAGE_CACHE_MAX_BYTES,
  PACKAGE_NEVER_CACHE_BYTES,
  REFETCH_SPINNER_MS,
  cacheableDetail,
  capOfflineCache,
  deserializeQueue,
  dropRemoved,
  enqueueInstall,
  evictPackages,
  evictedRenderState,
  failQueued,
  flushPlan,
  installKey,
  offlineBrowseView,
  pruneExpired,
  refetchBudget,
  serializeQueue,
  thumbnailKey,
  type CachedPackage,
  type OfflineEntry,
  type QueuedInstall,
} from '../src/marketplace/offline'

const NOW = Date.parse('2026-12-01T12:00:00Z')
const ago = (ms: number) => new Date(NOW - ms).toISOString()

function entry(over: Partial<OfflineEntry> = {}): OfflineEntry {
  return {
    key: 'theme:t1',
    kind: 'detail',
    fetchedAt: ago(60_000),
    lastUsedAt: ago(60_000),
    byteSize: 1024,
    body: { themeId: 't1', name: 'Calm' },
    ...over,
  }
}

describe('offline browse cache', () => {
  it('caches metadata and thumbnails but never reviews or counts', () => {
    const cached = cacheableDetail({
      themeId: 't1',
      name: 'Calm',
      reviews: [{ stars: 5 }],
      ratingCount: 12,
      installCount: 900,
      publisherCount: 3,
    })
    expect(cached).toEqual({ themeId: 't1', name: 'Calm' })
  })

  it('drops entries older than seven days at start', () => {
    const old = entry({ key: 'theme:old', fetchedAt: ago(OFFLINE_MAX_AGE_MS + 1000) })
    const fresh = entry({ key: 'theme:fresh' })
    expect(pruneExpired([old, fresh], NOW).map((e) => e.key)).toEqual(['theme:fresh'])
  })

  it('keeps the last 30 detail pages and 5 search sets', () => {
    const details = Array.from({ length: 40 }, (_, i) =>
      entry({ key: `theme:${i}`, fetchedAt: ago(i * 1000), lastUsedAt: ago(i * 1000) }),
    )
    const searches = Array.from({ length: 9 }, (_, i) =>
      entry({
        key: `search:${i}`,
        kind: 'search',
        fetchedAt: ago(i * 1000),
        lastUsedAt: ago(i * 1000),
      }),
    )
    const kept = capOfflineCache([...details, ...searches], NOW)
    expect(kept.filter((e) => e.kind === 'detail')).toHaveLength(OFFLINE_DETAIL_PAGES)
    expect(kept.filter((e) => e.kind === 'search')).toHaveLength(5)
  })

  it('evicts least recently used entries to stay under 8 MB', () => {
    const big = OFFLINE_CACHE_MAX_BYTES / 2
    const entries = [
      entry({ key: 'a', byteSize: big, lastUsedAt: ago(3000) }),
      entry({ key: 'b', byteSize: big, lastUsedAt: ago(2000) }),
      entry({ key: 'c', byteSize: big, lastUsedAt: ago(1000) }),
    ]
    const kept = capOfflineCache(entries, NOW)
    expect(kept.map((e) => e.key).sort()).toEqual(['b', 'c'])
  })

  it('states the age of the list instead of showing a fake empty state', () => {
    const view = offlineBrowseView([entry({ fetchedAt: ago(2 * 60 * 60 * 1000) })], NOW)
    expect(view.online).toBe(false)
    expect(view.ageLabel).toBe('2 hours ago')
    expect(view.offlineLine).toContain('Showing saved pages from 2 hours ago')
    expect(view.empty).toBe(false)
  })

  it('says plainly when nothing is cached at all', () => {
    const view = offlineBrowseView([], NOW)
    expect(view.empty).toBe(true)
    expect(view.offlineLine).toContain('nothing is cached yet')
  })

  it('caches thumbnails at the displayed size', () => {
    expect(thumbnailKey('t1', 320.4)).toBe('thumb:t1:320')
    expect(thumbnailKey('t1', 640)).not.toBe(thumbnailKey('t1', 320))
  })

  it('drops a removed theme on the next refresh, including its thumbnails', () => {
    const entries = [
      entry({ key: 'theme:t1' }),
      entry({ key: 'thumb:t1:320' }),
      entry({ key: 'theme:t2', body: { themeId: 't2' } }),
    ]
    expect(dropRemoved(entries, ['t1']).map((e) => e.key)).toEqual(['theme:t2'])
  })
})

describe('queued installs', () => {
  const base: QueuedInstall = {
    themeId: 't1',
    version: '1.0.0',
    queuedAt: ago(5000),
    status: 'pending',
  }

  it('holds at most ten pending installs', () => {
    const full = Array.from({ length: MAX_PENDING_INSTALLS }, (_, i) => ({
      ...base,
      themeId: `t${i}`,
    }))
    const result = enqueueInstall(full, { themeId: 'extra', version: '1.0.0', queuedAt: ago(0) })
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.code).toBe('limit')
  })

  it('is idempotent by theme and version', () => {
    const first = enqueueInstall([base], { themeId: 't1', version: '1.0.0', queuedAt: ago(0) })
    expect(first.ok).toBe(false)
    if (!first.ok) expect(first.code).toBe('duplicate')
    const other = enqueueInstall([base], { themeId: 't1', version: '1.1.0', queuedAt: ago(0) })
    expect(other.ok).toBe(true)
    expect(installKey('t1', '1.1.0')).toBe('t1@1.1.0')
  })

  it('flushes in queue order, one at a time, a second apart', () => {
    const queue = [base, { ...base, themeId: 't2' }, { ...base, themeId: 't3' }]
    expect(flushPlan(queue).map((step) => [step.themeId, step.startAfterMs])).toEqual([
      ['t1', 0],
      ['t2', FLUSH_GAP_MS],
      ['t3', FLUSH_GAP_MS * 2],
    ])
  })

  it('marks a failure with its reason and removes it from the queue', () => {
    const { queue, failed } = failQueued([base], 't1', '1.0.0', 'integrity')
    expect(queue).toHaveLength(0)
    expect(failed.status).toBe('failed')
    expect(failed.failure?.reason).toBe('integrity')
    const gone = failQueued([base], 't1', '1.0.0', 'unavailable')
    expect(gone.failed.failure?.message).toBe('This theme is no longer available.')
  })

  it('survives a restart on the same device only', () => {
    const raw = serializeQueue([base], 'device-a')
    expect(deserializeQueue(raw, 'device-a')).toHaveLength(1)
    expect(deserializeQueue(raw, 'device-b')).toEqual([])
    expect(deserializeQueue('not json', 'device-a')).toEqual([])
  })
})

describe('package cache eviction', () => {
  const pkg = (over: Partial<CachedPackage>): CachedPackage => ({
    themeId: 't1',
    byteSize: 1024,
    lastUsedAt: ago(1000),
    usedRecently: false,
    ...over,
  })

  const MB8 = 8 * 1024 * 1024
  const staleFillers = (count: number) =>
    Array.from({ length: count }, (_, i) =>
      pkg({ themeId: `s${i}`, byteSize: MB8, lastUsedAt: ago((i + 1) * 1000) }),
    )

  it('never evicts the active theme, even when the cap is reached', () => {
    const active = pkg({ themeId: 'active', byteSize: MB8, lastUsedAt: ago(90_000) })
    const result = evictPackages([active, ...staleFillers(6)], 'active')
    expect(result.kept.map((p) => p.themeId)).toContain('active')
    expect(result.evicted).toHaveLength(1)
    const total = result.kept.reduce((sum, p) => sum + p.byteSize, 0)
    // The protected theme is kept even when it pushes the total past the cap.
    expect(total).toBeLessThanOrEqual(PACKAGE_CACHE_MAX_BYTES + MB8)
  })

  it('protects a theme used in the last seven days', () => {
    const recent = pkg({
      themeId: 'recent',
      byteSize: MB8,
      usedRecently: true,
      lastUsedAt: ago(500_000),
    })
    const result = evictPackages([recent, ...staleFillers(6)], null)
    expect(result.kept.map((p) => p.themeId)).toContain('recent')
    expect(result.evicted).toHaveLength(1)
  })

  it('never caches a package over 8 MB', () => {
    const huge = pkg({ themeId: 'huge', byteSize: PACKAGE_NEVER_CACHE_BYTES + 1 })
    const result = evictPackages([huge], null)
    expect(result.evicted).toEqual(['huge'])
    expect(result.kept).toHaveLength(0)
  })

  it('leaves the user content alone', () => {
    expect(evictPackages([], null).untouched).toEqual(['pages', 'layouts', 'notes'])
  })

  it('falls back visibly to neutral tokens for an evicted theme', () => {
    const state = evictedRenderState('t1', ['t1'])
    expect(state.tokens).not.toBeNull()
    expect(state.notice).toContain('neutral colours')
    expect(evictedRenderState('t2', ['t1'])).toEqual({ tokens: null, notice: null })
  })

  it('refetches once with a 300 ms spinner budget', () => {
    expect(refetchBudget()).toEqual({ attempts: 1, spinnerMs: REFETCH_SPINNER_MS })
  })
})
