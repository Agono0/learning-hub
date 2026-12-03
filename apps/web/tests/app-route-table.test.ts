/**
 * The route table the probe reads (unit C6).
 *
 * This exists because the first version of the table was empty and nothing noticed: every
 * `route.ts` under `app/api` is a re-export, the parser only read inline method exports, and the
 * probe answered "Not found" for a path that is routed. A false 404 and a true one look identical
 * on a diagnostics screen, so the table itself is what gets tested.
 */
import { describe, expect, it } from 'vitest'

import { appRouteTable } from '../src/server/platform/app-route-table'

describe('the app route table', () => {
  it('reads every route file, including the ones that only re-export their methods', async () => {
    const table = await appRouteTable()
    expect(table).not.toBeNull()
    // 864 route files at the time of writing; the point is that none of them came out empty.
    expect(table!.files).toBeGreaterThan(500)
    expect(table!.routes.length).toBeGreaterThan(table!.files)
    expect(table!.dynamic).toBeGreaterThan(0)
  })

  it('holds a literal route that is a pure re-export', async () => {
    const table = await appRouteTable()
    const route = table!.routes.find((entry) => entry.path === '/api/platform/server-surface')
    expect(route?.method).toBe('GET')
  })

  it('holds a matcher for a route with a dynamic segment', async () => {
    const table = await appRouteTable()
    const url = new URL('http://hub.test/api/cards/card-42')
    const route = table!.routes.find((entry) => entry.match?.(url))
    expect(route).toBeDefined()
    expect(route?.path).toBeUndefined()
  })
})
