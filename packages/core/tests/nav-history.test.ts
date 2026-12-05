import { describe, expect, it } from 'vitest'
import {
  EMPTY_NAV_HISTORY,
  NAV_HISTORY_MAX,
  canGoBack,
  canGoForward,
  goBack,
  goForward,
  isAppPath,
  isPendingMove,
  parseNavHistory,
  recordScroll,
  serializeNavHistory,
  visit,
  type NavHistory,
} from '../src/nav/history'

const go = (h: NavHistory, paths: string[]): NavHistory =>
  paths.reduce((acc, p, i) => visit(acc, p, { now: 1000 + i }), h)

describe('visit', () => {
  it('records routes in order and points at the last', () => {
    const h = go(EMPTY_NAV_HISTORY, ['/', '/review', '/courses'])
    expect(h.entries.map((e) => e.path)).toEqual(['/', '/review', '/courses'])
    expect(h.index).toBe(2)
  })
  it('does not add a second entry for the page you are on', () => {
    const h = go(EMPTY_NAV_HISTORY, ['/', '/review'])
    expect(visit(h, '/review', { now: 5 })).toBe(h)
  })
  it('holds 50 entries and drops the oldest first', () => {
    const paths = Array.from({ length: 60 }, (_, i) => `/p${i}`)
    const h = go(EMPTY_NAV_HISTORY, paths)
    expect(h.entries).toHaveLength(NAV_HISTORY_MAX)
    expect(h.entries[0]?.path).toBe('/p10')
    expect(h.entries[49]?.path).toBe('/p59')
    expect(h.index).toBe(49)
  })
  it('records nothing in private mode', () => {
    const h = visit(EMPTY_NAV_HISTORY, '/vault', { now: 1, privateMode: true })
    expect(h).toBe(EMPTY_NAV_HISTORY)
  })
  it('refuses paths that leave the app', () => {
    for (const bad of ['https://evil.example', '//evil.example', '/\\evil', 'review', '', '/a\nb'])
      expect(isAppPath(bad)).toBe(false)
    expect(visit(EMPTY_NAV_HISTORY, '//evil.example', { now: 1 })).toBe(EMPTY_NAV_HISTORY)
  })
})

describe('back and forward', () => {
  it('goes back, then forward, and stops at both ends', () => {
    let h = go(EMPTY_NAV_HISTORY, ['/a', '/b', '/c'])
    expect(canGoForward(h)).toBe(false)
    const m1 = goBack(h)
    expect(m1.target?.path).toBe('/b')
    h = m1.history
    h = goBack(h).history
    expect(canGoBack(h)).toBe(false)
    expect(goBack(h).target).toBeNull()
    expect(goForward(h).target?.path).toBe('/b')
    expect(goForward(goForward(h).history).target?.path).toBe('/c')
    expect(goForward(goForward(goForward(h).history).history).target).toBeNull()
  })
  it('opening something new after back clears the forward entries', () => {
    let h = go(EMPTY_NAV_HISTORY, ['/a', '/b', '/c'])
    h = goBack(h).history
    h = visit(h, '/d', { now: 9 })
    expect(h.entries.map((e) => e.path)).toEqual(['/a', '/b', '/d'])
    expect(canGoForward(h)).toBe(false)
  })
  it('restores the scroll position of the entry it returns to', () => {
    let h = go(EMPTY_NAV_HISTORY, ['/a', '/b'])
    h = goBack(h).history
    h = recordScroll(h, 0)
    h = goForward(h).history
    h = recordScroll(h, 480.6)
    expect(goBack(h).target?.scrollY).toBe(0)
    const back = goBack(go(EMPTY_NAV_HISTORY, ['/a']))
    expect(back.target).toBeNull()
    let h2 = go(EMPTY_NAV_HISTORY, ['/a', '/b'])
    h2 = goBack(h2).history
    h2 = recordScroll(h2, 300)
    h2 = goForward(h2).history
    expect(goBack(h2).target?.scrollY).toBe(300)
  })
  it('does not treat a move it caused as a new visit', () => {
    const h = goBack(go(EMPTY_NAV_HISTORY, ['/a', '/b'])).history
    expect(isPendingMove(h, '/a', '/a')).toBe(true)
    expect(isPendingMove(h, '/a', '/b')).toBe(false)
    expect(isPendingMove(h, null, '/a')).toBe(false)
  })
})

describe('storage', () => {
  it('round trips', () => {
    const h = goBack(go(EMPTY_NAV_HISTORY, ['/a', '/b?id=3', '/c'])).history
    expect(parseNavHistory(serializeNavHistory(h))).toEqual(h)
  })
  it('gives an empty history for corrupt or foreign data', () => {
    for (const raw of [null, '', '{', '[]', '{"v":2,"entries":[]}', '{"v":1,"entries":"x"}'])
      expect(parseNavHistory(raw)).toEqual(EMPTY_NAV_HISTORY)
  })
  it('drops bad rows and keeps the index on the same entry', () => {
    const raw = JSON.stringify({
      v: 1,
      index: 2,
      entries: [
        { path: 'https://x.example', at: 1, scrollY: 0 },
        { path: '/a', at: 2, scrollY: 10 },
        { path: '/b', at: 3, scrollY: -5 },
      ],
    })
    const h = parseNavHistory(raw)
    expect(h.entries.map((e) => e.path)).toEqual(['/a', '/b'])
    expect(h.entries[1]?.scrollY).toBe(0)
    expect(h.index).toBe(1)
  })
  it('caps an oversized stored list to the newest 50', () => {
    const entries = Array.from({ length: 70 }, (_, i) => ({ path: `/p${i}`, at: i, scrollY: 0 }))
    const h = parseNavHistory(JSON.stringify({ v: 1, index: 69, entries }))
    expect(h.entries).toHaveLength(50)
    expect(h.entries[0]?.path).toBe('/p20')
    expect(h.index).toBe(49)
  })
})

import { isPrivateRoute } from '../src/nav/history'

describe('private routes', () => {
  it('matches the vault screens and their children only', () => {
    expect(isPrivateRoute('/private-vault')).toBe(true)
    expect(isPrivateRoute('/private-vault/item?id=2')).toBe(true)
    expect(isPrivateRoute('/settings/vault-metadata?x=1')).toBe(true)
    expect(isPrivateRoute('/private-vaults-are-nice')).toBe(false)
    expect(isPrivateRoute('/review')).toBe(false)
  })
})
