import { describe, expect, it } from 'vitest'
import { authenticatedPaths, manifestKeys, routeManifest } from '../src/platform-server/manifest'
import type { RouteLike } from '../src/platform-server/routing'

const routes: RouteLike[] = [
  { method: 'GET', path: '/health' },
  { method: 'GET', path: '/healthz' },
  { method: 'POST', path: '/review' },
  { method: 'GET', match: (url) => url.pathname.startsWith('/decks/') },
]

describe('route manifest (PLAT-1775)', () => {
  it('lists path routes sorted and counts matcher routes separately', () => {
    const manifest = routeManifest(routes)
    expect(manifest.entries.map((e) => `${e.method} ${e.path}`)).toEqual([
      'GET /health',
      'GET /healthz',
      'POST /review',
    ])
    expect(manifest.matcherCount).toBe(1)
  })

  it('marks only the liveness probe as unauthenticated', () => {
    const manifest = routeManifest(routes)
    expect(manifest.entries.filter((e) => e.unauthenticated).map((e) => e.path)).toEqual([
      '/healthz',
    ])
  })

  it('counts the surface by method', () => {
    expect(routeManifest(routes).counts).toEqual({ GET: 3, POST: 1 })
  })

  it('exposes the keys a parity check compares', () => {
    expect(manifestKeys(routeManifest(routes))).toEqual([
      'GET /health',
      'GET /healthz',
      'POST /review',
    ])
  })

  it('lists what needs a token only when a token is configured', () => {
    const manifest = routeManifest(routes)
    expect(authenticatedPaths(manifest, false)).toEqual([])
    expect(authenticatedPaths(manifest, true)).toEqual(['/health', '/review'])
  })

  it('says nothing about a matcher route it cannot publish', () => {
    const manifest = routeManifest([{ method: 'GET', match: () => true }])
    expect(manifest.entries).toEqual([])
    expect(manifest.matcherCount).toBe(1)
  })
})
