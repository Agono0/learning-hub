/**
 * The system surface the server serves, the surface core states, and the ladder that guards it are
 * one table.
 *
 * `apps/server/src/routes/system.ts` is what answers. `packages/core/src/platform-server/system.ts`
 * is what the product says the surface is, and the guard's ladder decides which of those routes
 * answer without a token. The two drifted once and nothing failed: core listed three routes while
 * the server served five, and core's public set named only `/healthz` while the guard also let
 * `/readyz` through (REL-2610). This test is the tie. A route added on either side, or an auth tier
 * that stops matching the ladder, fails here by name.
 */
import { describe, expect, it } from 'vitest'
import { systemRoutes } from '../../../apps/server/src/routes/system'
import { readGuardConfig } from '@learning-hub/core/platform-server/guard'
import { checkRequest, type GuardRequestLike } from '@learning-hub/core/platform-server/verdict'
import {
  SYSTEM_ROUTES,
  isSystemRoute,
  publicSystemRoutes,
} from '@learning-hub/core/platform-server/system'

const served = systemRoutes.map((route) => `${route.method} ${route.path}`)
const stated = SYSTEM_ROUTES.map((route) => `${route.method} ${route.path}`)

const probe = (method: string, path: string): GuardRequestLike => ({
  method,
  url: path,
  host: '127.0.0.1:3300',
  origin: null,
  secFetchSite: null,
  authorization: null,
  contentType: null,
  hasBody: false,
})

describe('the served system surface and the stated one are the same table', () => {
  it('serves exactly the routes core records, in the same order', () => {
    expect(served).toEqual(stated)
  })

  it('serves nothing twice', () => {
    expect(new Set(served).size).toBe(served.length)
  })

  it('recognises every served route as a system route', () => {
    for (const route of systemRoutes) expect(isSystemRoute(route.method, route.path)).toBe(true)
  })
})

describe('the ladder and the table agree on which routes answer without a token', () => {
  const tokenConfigured = readGuardConfig({ LEARNING_HUB_API_TOKEN: 'tok' })

  it('answers every public route without a token and refuses every guarded one', () => {
    for (const route of SYSTEM_ROUTES) {
      const verdict = checkRequest(probe(route.method, route.path), tokenConfigured)
      if (route.auth === 'public') {
        expect(verdict, `${route.method} ${route.path} is public`).toEqual({ ok: true })
      } else {
        expect(verdict, `${route.method} ${route.path} is guarded`).toMatchObject({ status: 401 })
      }
    }
  })

  it('names exactly the public routes in the public set', () => {
    expect(publicSystemRoutes().map((route) => route.path)).toEqual(
      SYSTEM_ROUTES.filter((route) => route.auth === 'public').map((route) => route.path),
    )
  })
})
