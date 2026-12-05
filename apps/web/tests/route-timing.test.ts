import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import {
  MAX_ROUTE_TIMINGS,
  SLOW_ROUTE_MS,
  clearRouteTimings,
  recordRouteTiming,
  routeTimings,
  setRouteTimingLogger,
  slowRoutes,
} from '@/server/route-timing'

/**
 * The server-side counterpart to the client request log: which handler was slow, with
 * the path scrubbed so a route timing can never remember an id or a token.
 */
const T0 = '2026-12-02T01:00:00.000Z'

function timing(over: Partial<Parameters<typeof recordRouteTiming>[0]> = {}) {
  return { path: '/api/decks', method: 'GET', ms: 10, status: 200, at: T0, ...over }
}

const lines: string[] = []

beforeEach(() => {
  lines.length = 0
  setRouteTimingLogger({ warn: (_message, line) => lines.push(line) })
})

afterEach(() => {
  clearRouteTimings()
  setRouteTimingLogger(null)
})

describe('what gets kept', () => {
  it('drops a fast success', () => {
    recordRouteTiming(timing({ ms: 5 }))
    expect(routeTimings()).toHaveLength(0)
  })

  it('keeps a slow success', () => {
    recordRouteTiming(timing({ ms: SLOW_ROUTE_MS + 1 }))
    expect(routeTimings()).toHaveLength(1)
  })

  it('keeps a fast failure, because a route that fails quickly is still failing', () => {
    recordRouteTiming(timing({ ms: 3, status: 500 }))
    expect(routeTimings()).toHaveLength(1)
  })

  it('drops the oldest when the ring is full', () => {
    for (let i = 0; i < MAX_ROUTE_TIMINGS + 3; i++) {
      recordRouteTiming(timing({ path: `/api/r${i}`, ms: 2000 }), true)
    }
    const kept = routeTimings()
    expect(kept).toHaveLength(MAX_ROUTE_TIMINGS)
    expect(kept[0]?.path).toBe('/api/r3')
  })
})

describe('what gets shown', () => {
  it('sorts slowest first', () => {
    recordRouteTiming(timing({ path: '/api/a', ms: 900 }), true)
    recordRouteTiming(timing({ path: '/api/b', ms: 4000 }), true)
    recordRouteTiming(timing({ path: '/api/c', ms: 1500 }), true)
    expect(slowRoutes().map((t) => t.path)).toEqual(['/api/b', '/api/c', '/api/a'])
  })
})

describe('scrubbing', () => {
  it('never keeps a query string', () => {
    recordRouteTiming(timing({ path: '/api/decks?share=shr_8f3ac1b27d4e8c9a0b1' }), true)
    expect(routeTimings()[0]?.path).toBe('/api/decks')
  })

  it('never keeps an id segment', () => {
    recordRouteTiming(timing({ path: '/api/decks/42/cards' }), true)
    expect(routeTimings()[0]?.path).toBe('/api/decks/:id/cards')
  })

  it('never keeps a share token in a path segment', () => {
    recordRouteTiming(timing({ path: '/api/share/8f3ac1b27d4e8c9a0b1' }), true)
    expect(routeTimings()[0]?.path).toBe('/api/share/:id')
  })
})

describe('the log line', () => {
  it('is written for a slow route, with the scrubbed path and the numbers', () => {
    recordRouteTiming(timing({ path: '/api/decks/42?token=abc', ms: 1200, status: 200 }))
    expect(lines).toHaveLength(1)
    const line = JSON.parse(lines[0]!) as Record<string, unknown>
    expect(line).toMatchObject({
      action: 'api.route.slow',
      path: '/api/decks/:id',
      method: 'GET',
      durationMs: 1200,
      status: 200,
    })
    expect(lines[0]).not.toContain('abc')
    expect(lines[0]).not.toContain('42')
  })

  it('is not written for a fast success', () => {
    recordRouteTiming(timing({ ms: 5 }))
    expect(lines).toHaveLength(0)
  })
})
