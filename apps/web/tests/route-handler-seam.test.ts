/**
 * The seam handlers are created through (T4).
 *
 * A handler built by a factory at runtime has no route file of its own, so a sweep that walks
 * `app/api` cannot see it: no shim re-exports it, and `check-route-wiring.mjs` reads files. It is
 * still reachable and still answers, so the seam has to be findable another way. These tests hold
 * that property: a factory-made handler is identifiable from the function itself, a plain function
 * is not, and the mark does not leak into anything that serialises the export.
 */
import { describe, expect, it } from 'vitest'
import { isRouteHandler, routeHandlerMark, withRoute } from '../src/lib/api'

describe('the route handler seam', () => {
  it('marks a handler created by withRoute', () => {
    const handler = withRoute(async () => Response.json({ ok: true }))
    expect(isRouteHandler(handler)).toBe(true)
    expect(routeHandlerMark(handler)).toEqual({ factory: 'withRoute' })
  })

  it('finds a handler created in a loop, which no route-file sweep would ever see', () => {
    // The shape that motivates the seam: handlers from a table, exported under computed names.
    const table = ['alpha', 'beta', 'gamma']
    const built: Record<string, unknown> = {}
    for (const name of table) {
      built[name] = withRoute(async () => Response.json({ name }))
    }
    const found = Object.entries(built).filter(([, value]) => isRouteHandler(value))
    expect(found.map(([name]) => name)).toEqual(['alpha', 'beta', 'gamma'])
    for (const [, value] of found) expect(routeHandlerMark(value)?.factory).toBe('withRoute')
  })

  it('does not mark a function that never went through a factory', () => {
    const plain = async () => Response.json({ ok: true })
    expect(isRouteHandler(plain)).toBe(false)
    expect(routeHandlerMark(plain)).toBeNull()
    expect(isRouteHandler({ GET: plain })).toBe(false)
    expect(isRouteHandler(undefined)).toBe(false)
  })

  it('keeps the mark off anything that serialises the export', () => {
    const handler = withRoute(async () => Response.json({ ok: true }))
    expect(Object.keys(handler)).toEqual([])
    // A function serialises to nothing; the point is that the mark changes that not at all.
    expect(JSON.stringify({ handler })).toBe('{}')
    expect(Object.getOwnPropertySymbols(handler)).toEqual([
      Symbol.for('learning-hub.route-handler'),
    ])
  })

  it('still answers like a handler after being marked', async () => {
    const handler = withRoute(async () => Response.json({ ok: true }, { status: 201 }))
    const res = await handler(new Request('http://localhost/api/anything'))
    expect(res.status).toBe(201)
    expect(await res.json()).toEqual({ ok: true })
  })
})
