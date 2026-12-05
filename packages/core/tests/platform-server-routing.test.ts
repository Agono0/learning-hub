import { describe, expect, it } from 'vitest'
import {
  duplicateRouteKeys,
  findRoute,
  notFoundMessage,
  routeCounts,
  routeKey,
  type RouteLike,
} from '../src/platform-server/routing'

const table: RouteLike[] = [
  { method: 'GET', path: '/health' },
  { method: 'GET', path: '/decks' },
  { method: 'POST', path: '/review' },
  { method: 'GET', match: (url) => url.pathname.startsWith('/decks/') },
]

describe('route keys (PLAT-1775)', () => {
  it('keys a path route by method and exact path', () => {
    expect(routeKey({ method: 'GET', path: '/decks' })).toBe('GET /decks')
  })

  it('claims no key for a matcher route', () => {
    expect(routeKey({ method: 'GET', match: () => true })).toBeNull()
  })

  it('reports a key claimed twice, once, in first-claim order', () => {
    const duplicated: RouteLike[] = [
      { method: 'GET', path: '/a' },
      { method: 'POST', path: '/b' },
      { method: 'GET', path: '/a' },
      { method: 'GET', path: '/a' },
    ]
    expect(duplicateRouteKeys(duplicated)).toEqual(['GET /a'])
  })

  it('does not treat the same path under two methods as a duplicate', () => {
    expect(
      duplicateRouteKeys([
        { method: 'GET', path: '/x' },
        { method: 'POST', path: '/x' },
      ]),
    ).toEqual([])
  })

  it('counts the surface by method', () => {
    expect(routeCounts(table)).toEqual({ GET: 3, POST: 1 })
  })
})

describe('route lookup (PLAT-1775)', () => {
  it('resolves an exact path and reports its index', () => {
    const found = findRoute(table, 'GET', new URL('http://127.0.0.1:3300/decks'))
    expect(found.kind).toBe('match')
    if (found.kind === 'match') expect(found.index).toBe(1)
  })

  it('ignores the query when matching an exact path', () => {
    expect(findRoute(table, 'GET', new URL('http://127.0.0.1:3300/decks?due=1')).kind).toBe('match')
  })

  it('falls through to a matcher route', () => {
    const found = findRoute(table, 'GET', new URL('http://127.0.0.1:3300/decks/42'))
    expect(found.kind).toBe('match')
    if (found.kind === 'match') expect(found.index).toBe(3)
  })

  it('takes the method literally, so the wrong method is a miss', () => {
    expect(findRoute(table, 'POST', new URL('http://127.0.0.1:3300/decks'))).toEqual({
      kind: 'not-found',
      method: 'POST',
      pathname: '/decks',
    })
  })

  it('uppercases the incoming method before comparing', () => {
    expect(findRoute(table, 'get', new URL('http://127.0.0.1:3300/decks')).kind).toBe('match')
  })

  it('lets the first claim win when two routes would both match', () => {
    const shadowed: RouteLike[] = [
      { method: 'GET', path: '/decks' },
      { method: 'GET', match: () => true },
    ]
    const found = findRoute(shadowed, 'GET', new URL('http://127.0.0.1:3300/decks'))
    expect(found.kind).toBe('match')
    if (found.kind === 'match') expect(found.index).toBe(0)
  })
})

describe('404 message shape (PLAT-1775)', () => {
  it('names method and pathname and never the query', () => {
    const url = new URL('http://127.0.0.1:3300/nope?token=secret')
    expect(notFoundMessage('get', url)).toBe('Not found: GET /nope')
    expect(notFoundMessage('post', url)).not.toContain('secret')
  })
})
