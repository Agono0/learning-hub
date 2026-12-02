import { describe, expect, it } from 'vitest'
import {
  areaSizes,
  claimedKeys,
  compositionGaps,
  crossAreaShadows,
  emptyAreas,
  type AreaTable,
} from '../src/platform-server/route-areas'

const system: AreaTable = {
  area: 'system',
  routes: [
    { method: 'GET', path: '/health' },
    { method: 'GET', path: '/healthz' },
    { method: 'GET', path: '/plugins' },
  ],
}

const review: AreaTable = {
  area: 'review',
  routes: [
    { method: 'POST', path: '/review' },
    { method: 'GET', path: '/review/queue' },
  ],
}

const notes: AreaTable = {
  area: 'notes',
  routes: [{ method: 'GET', path: '/notes' }],
}

describe('claimed keys per area (PLAT-1777)', () => {
  it('claims one key per path route, in table order', () => {
    expect(claimedKeys(review)).toEqual(['POST /review', 'GET /review/queue'])
  })

  it('claims nothing for a matcher route', () => {
    const table: AreaTable = {
      area: 'studios',
      routes: [{ method: 'GET', match: (url) => url.pathname.startsWith('/studios/') }],
    }
    expect(claimedKeys(table)).toEqual([])
  })

  it('counts routes per area', () => {
    expect(areaSizes([system, review, notes])).toEqual([
      { area: 'system', routes: 3 },
      { area: 'review', routes: 2 },
      { area: 'notes', routes: 1 },
    ])
  })
})

describe('cross-area shadows (PLAT-1777)', () => {
  it('names the area that keeps the route and the ones that can never run', () => {
    const colliding: AreaTable[] = [
      system,
      { area: 'curriculum', routes: [{ method: 'GET', path: '/plugins' }] },
      { area: 'studios', routes: [{ method: 'GET', path: '/plugins' }] },
    ]
    expect(crossAreaShadows(colliding)).toEqual([
      { key: 'GET /plugins', winner: 'system', shadowed: ['curriculum', 'studios'] },
    ])
  })

  it('reports nothing when every area owns its keys', () => {
    expect(crossAreaShadows([system, review, notes])).toEqual([])
  })

  it('treats the same path under a different method as a separate key', () => {
    const tables: AreaTable[] = [
      { area: 'notes', routes: [{ method: 'GET', path: '/notes' }] },
      { area: 'notes-write', routes: [{ method: 'POST', path: '/notes' }] },
    ]
    expect(crossAreaShadows(tables)).toEqual([])
  })

  it('does not report a duplicate inside one area as a cross-area shadow', () => {
    const tables: AreaTable[] = [
      {
        area: 'review',
        routes: [
          { method: 'POST', path: '/review' },
          { method: 'POST', path: '/review' },
        ],
      },
    ]
    expect(crossAreaShadows(tables)).toEqual([])
  })
})

describe('empty areas (PLAT-1777)', () => {
  it('names a module whose table serves nothing', () => {
    const tables: AreaTable[] = [system, { area: 'pairing', routes: [] }]
    expect(emptyAreas(tables)).toEqual(['pairing'])
  })

  it('does not call a matcher-only area empty', () => {
    const tables: AreaTable[] = [
      {
        area: 'studios',
        routes: [{ method: 'GET', match: (url) => url.pathname === '/studios' }],
      },
    ]
    expect(emptyAreas(tables)).toEqual([])
  })
})

describe('composition gaps (PLAT-1777)', () => {
  it('reports an area the composition never spreads', () => {
    expect(compositionGaps([system, review, notes], ['system', 'review'])).toEqual({
      missing: ['notes'],
      unknown: [],
      repeated: [],
    })
  })

  it('reports a name the composition spreads with no table behind it', () => {
    expect(compositionGaps([system], ['system', 'habits'])).toEqual({
      missing: [],
      unknown: ['habits'],
      repeated: [],
    })
  })

  it('reports an area spread twice, once', () => {
    expect(compositionGaps([system, review], ['system', 'review', 'review'])).toEqual({
      missing: [],
      unknown: [],
      repeated: ['review'],
    })
  })

  it('is quiet when the composition covers every area exactly once', () => {
    expect(compositionGaps([system, review, notes], ['system', 'review', 'notes'])).toEqual({
      missing: [],
      unknown: [],
      repeated: [],
    })
  })
})
