/** Browsing rules for the marketplace (MKT-022). */
import { describe, expect, it } from 'vitest'
import { BUILTIN_DESIGNS } from '../src/design-systems'
import { buildListing } from '../src/marketplace/listing'
import type { Listing } from '../src/marketplace/types'
import {
  BROWSE_SORTS,
  TRY_MS,
  countDownload,
  downloadCount,
  hiddenItemAccess,
  orderBrowse,
  parseBrowseSort,
  previewScope,
  startTry,
  toCatalogSort,
  tryRemaining,
  visibleInBrowse,
} from '../src/marketplace/browse'
import type { Rating } from '../src/online/ratings'

const NOW = Date.parse('2026-12-01T00:00:00Z')

function listing(overrides: Partial<Listing> & { id: string }): Listing {
  const base = buildListing({
    doc: BUILTIN_DESIGNS[0],
    version: 1,
    source: 'imported',
    now: '2026-11-01T00:00:00.000Z',
  })
  return { ...base, ...overrides }
}

function rating(itemId: string, value: number, key: string): Rating {
  return {
    itemId,
    keyId: key,
    value,
    createdAt: NOW,
    updatedAt: NOW,
    keyCreatedAt: NOW - 30 * 86_400_000,
  }
}

describe('browse order names', () => {
  it('offers new, popular and top rated', () => {
    expect(BROWSE_SORTS).toEqual(['newest', 'popular', 'topRated', 'updated', 'name'])
  })

  it('maps the old installed order onto popular', () => {
    expect(parseBrowseSort('installed')).toBe('popular')
  })

  it('falls back to newest for an unknown order', () => {
    expect(parseBrowseSort('best')).toBe('newest')
    expect(parseBrowseSort(undefined)).toBe('newest')
  })

  it('refuses to hand the catalog an order it cannot express', () => {
    expect(toCatalogSort('popular')).toBe(null)
    expect(toCatalogSort('topRated')).toBe(null)
    expect(toCatalogSort('newest')).toBe('newest')
    expect(toCatalogSort('name')).toBe('name')
  })
})

describe('orderBrowse', () => {
  const items = [
    listing({ id: 'a', name: 'Alpha', installCount: 3, publishedAt: '2026-11-01T00:00:00.000Z' }),
    listing({ id: 'b', name: 'Beta', installCount: 9, publishedAt: '2026-11-20T00:00:00.000Z' }),
    listing({ id: 'c', name: 'Gamma', installCount: 9, publishedAt: '2026-10-01T00:00:00.000Z' }),
  ]

  it('orders by newest by default', () => {
    expect(orderBrowse(items, 'newest').map((item) => item.id)).toEqual(['b', 'a', 'c'])
  })

  it('orders popular by installs and breaks the tie on name', () => {
    expect(orderBrowse(items, 'popular').map((item) => item.id)).toEqual(['b', 'c', 'a'])
  })

  it('orders top rated with the Bayesian score, not the raw average', () => {
    const ratings = {
      a: [rating('a', 5, 'k1')],
      c: [rating('c', 4, 'k1'), rating('c', 4, 'k2'), rating('c', 4, 'k3'), rating('c', 4, 'k4')],
    }
    expect(orderBrowse(items, 'topRated', ratings, NOW).map((item) => item.id)).toEqual([
      'c',
      'a',
      'b',
    ])
  })

  it('leaves the input array alone', () => {
    const before = items.map((item) => item.id)
    orderBrowse(items, 'name')
    expect(items.map((item) => item.id)).toEqual(before)
  })
})

describe('try window', () => {
  it('lasts sixty seconds with a revert', () => {
    const session = startTry('item-1', 1_000)
    expect(session.endsAt - session.startedAt).toBe(TRY_MS)
    expect(tryRemaining(session, 30_000)).toEqual({
      remainingMs: 31_000,
      seconds: 31,
      expired: false,
      revertAvailable: true,
    })
  })

  it('counts down to zero and never below it', () => {
    const session = startTry('item-1', 1_000)
    expect(tryRemaining(session, 61_000).expired).toBe(true)
    expect(tryRemaining(session, 90_000).remainingMs).toBe(0)
  })

  it('keeps a preview sandboxed until Try or an install', () => {
    expect(previewScope('preview')).toBe('sandboxed')
    expect(previewScope('try')).toBe('global')
    expect(previewScope('installed')).toBe('global')
  })
})

describe('download counter', () => {
  it('counts a device key once per item', () => {
    const first = countDownload({}, 'item-1', 'device-a')
    expect(first.counted).toBe(true)
    const second = countDownload(first.counters, 'item-1', 'device-a')
    expect(second.counted).toBe(false)
    expect(downloadCount(second.counters, 'item-1')).toBe(1)
  })

  it('counts a second device and keeps the other items', () => {
    const state = { 'item-1': ['device-a'], 'item-2': ['device-b'] }
    const next = countDownload(state, 'item-1', 'device-c')
    expect(downloadCount(next.counters, 'item-1')).toBe(2)
    expect(downloadCount(next.counters, 'item-2')).toBe(1)
    expect(state['item-1']).toEqual(['device-a'])
  })

  it('reports zero for an item nobody downloaded', () => {
    expect(downloadCount({}, 'item-9')).toBe(0)
  })
})

describe('what browse hides', () => {
  const item = listing({ id: 'item-1', author: 'Sam' })

  it('hides an item from a blocked author', () => {
    expect(
      visibleInBrowse(item, { blockedAuthors: new Set(['Sam']), hiddenItems: new Set() }),
    ).toBe(false)
  })

  it('hides a reported item', () => {
    expect(
      visibleInBrowse(item, { blockedAuthors: new Set(), hiddenItems: new Set(['item-1']) }),
    ).toBe(false)
  })

  it('shows a clean item', () => {
    expect(visibleInBrowse(item, { blockedAuthors: new Set(), hiddenItems: new Set() })).toBe(true)
  })

  it('stops new installs of a hidden item without breaking an existing copy', () => {
    expect(hiddenItemAccess(true, false)).toEqual({ canInstall: false, canDownloadExisting: false })
    expect(hiddenItemAccess(true, true)).toEqual({ canInstall: false, canDownloadExisting: true })
    expect(hiddenItemAccess(false, false)).toEqual({ canInstall: true, canDownloadExisting: true })
  })
})
