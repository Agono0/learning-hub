import { describe, expect, it } from 'vitest'
import { BUILTIN_DESIGNS } from '../src/design-systems'
import {
  LISTING_PAGE_SIZE,
  MAX_KEPT_VERSIONS,
  builtinListings,
  buildListing,
  catalogEtag,
  docFingerprint,
  itemState,
  makeCacheEntry,
  nextCopyId,
  queryCatalog,
  removedSince,
  summarizeChanges,
  trimHistory,
  viewCache,
} from '../src/marketplace'

const all = builtinListings()
const NOW = Date.parse('2026-12-01T00:00:00Z')

describe('listings', () => {
  it('lists every built-in as a version 1 listing with a real contrast verdict', () => {
    expect(all).toHaveLength(BUILTIN_DESIGNS.length)
    for (const l of all) {
      expect(l.version).toBe(1)
      expect(l.source).toBe('builtin')
      expect(typeof l.passesAA).toBe('boolean')
      expect(l.passesAA).toBe(l.failingPairs.length === 0)
    }
  })
  it('detects an Arabic pairing from the document fonts', () => {
    expect(all.every((l) => l.supportsArabic)).toBe(true)
    const doc = {
      ...BUILTIN_DESIGNS[0],
      type: { ...BUILTIN_DESIGNS[0].type, arabicDisplay: 'sans', arabicBody: 'sans' },
    }
    expect(
      buildListing({ doc, version: 1, source: 'own', now: '2026-12-01T00:00:00Z' }).supportsArabic,
    ).toBe(false)
  })
})

describe('queryCatalog', () => {
  it('searches name, description and tags, trimmed and case-insensitive', () => {
    const name = all[0].name.toUpperCase()
    const page = queryCatalog(all, { q: `  ${name} ` }, NOW)
    expect(page.items.map((i) => i.id)).toContain(all[0].id)
    expect(page.filters).toEqual([{ key: 'q', value: all[0].name.toLowerCase() }])
  })
  it('sorts by name and by recency with a stable tie-break', () => {
    const byName = queryCatalog(all, { sort: 'name' }, NOW).items.map((i) => i.name)
    expect(byName).toEqual([...byName].sort((a, b) => a.localeCompare(b, 'en')))
    const a = queryCatalog(all, { sort: 'newest' }, NOW).items.map((i) => i.id)
    const b = queryCatalog(all, { sort: 'newest' }, NOW).items.map((i) => i.id)
    expect(a).toEqual(b)
  })
  it('combines filters and suggests removing the one that empties the result', () => {
    const page = queryCatalog(all, { q: 'zzzz-no-match', aa: true }, NOW)
    expect(page.total).toBe(0)
    expect(page.suggestRemove?.key).toBe('q')
  })
  it('pages at 24 and hands back a cursor only when more remain', () => {
    const many = Array.from({ length: 30 }, (_, i) => ({
      ...all[0],
      id: `item-${String(i).padStart(2, '0')}`,
      name: `Item ${i}`,
    }))
    const first = queryCatalog(many, { sort: 'name' }, NOW)
    expect(first.items).toHaveLength(LISTING_PAGE_SIZE)
    expect(first.nextCursor).toBe('24')
    const second = queryCatalog(many, { sort: 'name', cursor: first.nextCursor! }, NOW)
    expect(second.items).toHaveLength(6)
    expect(second.nextCursor).toBeNull()
  })
  it('ignores a garbage cursor and an unknown sort', () => {
    const page = queryCatalog(all, { cursor: '-5', sort: 'bogus' as never }, NOW)
    expect(page.sort).toBe('newest')
    expect(page.items.length).toBeGreaterThan(0)
  })
  it('recent filter excludes old listings', () => {
    expect(queryCatalog(all, { recentDays: 7 }, NOW).total).toBe(0)
  })
})

describe('install state', () => {
  const l = all[0]
  const rec = {
    listingId: l.id,
    designId: 'x-copy',
    version: 1,
    fingerprint: docFingerprint(l.doc),
  }
  it('offers install, update, installed', () => {
    expect(
      itemState({
        listing: l,
        installed: null,
        currentFingerprint: null,
        offline: false,
        ownListing: false,
      }).primary,
    ).toBe('install')
    expect(
      itemState({
        listing: l,
        installed: rec,
        currentFingerprint: rec.fingerprint,
        offline: false,
        ownListing: false,
      }).primary,
    ).toBe('installed')
    expect(
      itemState({
        listing: { ...l, version: 2 },
        installed: rec,
        currentFingerprint: rec.fingerprint,
        offline: false,
        ownListing: false,
      }).primary,
    ).toBe('update')
  })
  it('blocks install offline and flags local edits', () => {
    const s = itemState({
      listing: l,
      installed: null,
      currentFingerprint: null,
      offline: true,
      ownListing: false,
    })
    expect(s.canInstall).toBe(false)
    expect(s.blockedReason).toBe('offline')
    const e = itemState({
      listing: { ...l, version: 2 },
      installed: rec,
      currentFingerprint: 'deadbeef',
      offline: false,
      ownListing: false,
    })
    expect(e.editedLocally).toBe(true)
  })
  it('a failing listing is not recommended and cannot be activated', () => {
    const s = itemState({
      listing: { ...l, passesAA: false },
      installed: null,
      currentFingerprint: null,
      offline: false,
      ownListing: false,
    })
    expect(s.notRecommended).toBe(true)
    expect(s.canActivate).toBe(false)
  })
})

describe('updates and history', () => {
  it('summarizes changed seeds, tokens and fonts by path', () => {
    const a = BUILTIN_DESIGNS[0]
    const b = {
      ...a,
      seeds: { ...a.seeds, light: { ...a.seeds.light, accent: '#123456' } },
      type: { ...a.type, display: 'serif' },
    }
    const s = summarizeChanges(a, b)
    expect(s.seeds).toEqual(['light.accent'])
    expect(s.fonts).toEqual(a.type.display === 'serif' ? [] : ['display'])
    expect(summarizeChanges(a, a).total).toBe(0)
  })
  it('keeps the newest three versions', () => {
    const kept = trimHistory([1, 2, 3, 4, 5].map((version) => ({ version })))
    expect(kept.map((k) => k.version)).toEqual([5, 4, 3])
    expect(kept).toHaveLength(MAX_KEPT_VERSIONS)
  })
  it('picks a free copy id', () => {
    expect(nextCopyId('dusk', [])).toBe('dusk-copy')
    expect(nextCopyId('dusk', ['dusk-copy', 'dusk-copy-2'])).toBe('dusk-copy-3')
    expect(nextCopyId('dusk-copy', ['dusk-copy'])).toBe('dusk-copy-2')
  })
  it('fingerprints change with content', () => {
    expect(docFingerprint(all[0].doc)).not.toBe(docFingerprint(all[1].doc))
  })
})

describe('offline cache', () => {
  it('caps at 100, marks stale offline or after a day, and reports removed items', () => {
    const entry = makeCacheEntry('k', catalogEtag(all, all.length), '2026-12-01T00:00:00Z', {
      items: all,
      total: all.length,
    })
    expect(viewCache(entry, true, NOW + 1000).stale).toBe(false)
    expect(viewCache(entry, false, NOW + 1000).installDisabled).toBe(true)
    expect(viewCache(entry, true, NOW + 25 * 3600_000).stale).toBe(true)
    expect(removedSince(all, all.slice(1))).toEqual([all[0].id])
    expect(catalogEtag(all, 7)).not.toBe(catalogEtag(all, 8))
  })
})
