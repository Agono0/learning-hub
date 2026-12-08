/**
 * Every handler module exports an access declaration, and the declaration says something real.
 *
 * `scripts/check-access-declarations.mjs` already settles the pair that drifts silently: it derives
 * the declaration from the gate calls in the file and fails when the two disagree, in both directions
 * (#2817, #6667). This test covers the part that check cannot see, because it compares the
 * declaration to the code rather than to the catalog:
 *
 * 1. **The declaration is exported.** A `const access` nobody can import is a note in a file; the
 *    route cannot be asked what it requires, and the census can only read it by regex. Every module
 *    exports it (#6667).
 * 2. **Its ids exist.** `capability: 'row.writ'` is not a gate call, so the drift check has nothing
 *    to compare it with and passed it. Here it fails.
 * 3. **Its scope is one of the four** the app uses, and it names no key the app does not read.
 * 4. **Public means recorded.** A module that answers without a principal, on a path neither
 *    `PUBLIC_ROUTES` nor `scripts/access-exemptions.json` carries a reason for, is a public route
 *    nobody argued for - and a path that carries a reason while its own module says `public: false`
 *    is a reason attached to nothing. Both directions, because "who may call" and "who says so" are
 *    the same fact read twice. The two files together are the record: `PUBLIC_ROUTES` for the
 *    surfaces that exist before a session does, the exemptions file for the possession routes whose
 *    credential is a token in the address.
 *
 * The declarations are read through the hub registry, which imports every handler module once, so
 * this walks the routes the app actually serves rather than a second copy of the file list.
 *
 * Refs #2817, #6667.
 */
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join, relative, resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { PUBLIC_ROUTES } from '@learning-hub/core/permissions/guard'

import { ROUTE_ACCESS_SCOPES, routeAccessProblems, type RouteAccess } from '../src/server/route-access'

const SRC = resolve(__dirname, '../src')
const HANDLERS = join(SRC, 'server/handlers')

/** Every `route.ts` under src/server/handlers. */
function routeFiles(dir: string = HANDLERS): string[] {
  const out: string[] = []
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry)
    if (statSync(full).isDirectory()) out.push(...routeFiles(full))
    else if (entry === 'route.ts') out.push(full)
  }
  return out
}

const files = routeFiles()

describe('every handler module exports its access declaration', () => {
  it('finds the handler tree', () => {
    expect(files.length).toBeGreaterThan(1000)
  })

  it('exports one from every route module', () => {
    const missing = files.filter(
      (file) => !/^export const access = \{/m.test(readFileSync(file, 'utf8')),
    )
    expect(
      missing.map((file) => relative(SRC, file)),
      'a declaration that cannot be imported cannot be asked what the route requires',
    ).toEqual([])
  })
})

describe('the declaration says something the catalog can confirm', () => {
  it('carries a declaration on every registered route, and validates each one', async () => {
    const { registeredRoutes } = await import('@/hub/handlers-registry')
    const routes = registeredRoutes()
    expect(routes.length).toBeGreaterThan(1000)

    const undeclared: string[] = []
    const problems: string[] = []
    for (const route of routes) {
      if (route.access === undefined) undeclared.push(`${route.method} ${route.path}`)
      else problems.push(...routeAccessProblems(`${route.method} ${route.path}`, route.access))
    }
    expect(undeclared, 'a registered route carries no access declaration').toEqual([])
    expect(problems).toEqual([])
  })

  it('agrees with PUBLIC_ROUTES in both directions', async () => {
    const { registeredRoutes } = await import('@/hub/handlers-registry')
    const declaredPublic = new Set<string>()
    const registered = new Set<string>()
    for (const route of registeredRoutes()) {
      const key = route.path.replace(/^\//, '')
      registered.add(key)
      if (route.access?.public === true) declaredPublic.add(key)
    }

    // The record, read as data: `PUBLIC_ROUTES` names `api/...` paths, the exemptions file names
    // handler-relative ones, and both are reasons a route may answer without a principal.
    const allowed = new Set(Object.keys(PUBLIC_ROUTES).map((path) => path.replace(/^api\//, '')))
    const exemptions = JSON.parse(
      readFileSync(resolve(__dirname, '../../../scripts/access-exemptions.json'), 'utf8'),
    ) as { route: string }[]
    for (const entry of exemptions) allowed.add(entry.route)
    expect(
      [...declaredPublic].filter((path) => !allowed.has(path)),
      'a module says it answers without a principal, and PUBLIC_ROUTES carries no reason for it',
    ).toEqual([])
    expect(
      [...allowed].filter((path) => registered.has(path) && !declaredPublic.has(path)),
      'PUBLIC_ROUTES carries a reason for a route whose own module does not claim it',
    ).toEqual([])
  })

  it('rejects a declaration the catalog cannot confirm', () => {
    const misspelled: RouteAccess = {
      public: false,
      scope: 'actor',
      capability: 'row.writ' as RouteAccess['capability'],
    }
    expect(routeAccessProblems('/api/x', misspelled)).toEqual([
      '/api/x: access.capability row.writ is not in the catalog',
    ])
    expect(routeAccessProblems('/api/x', undefined)).toEqual([
      '/api/x: no access declaration (export a const access = {...} as const)',
    ])
    expect(routeAccessProblems('/api/x', { public: false, scope: 'nowhere' })).toEqual([
      `/api/x: access.scope must be one of ${ROUTE_ACCESS_SCOPES.join(', ')}, got nowhere`,
    ])
    expect(routeAccessProblems('/api/x', { public: false, scope: 'actor', GET: {} })).toEqual([
      '/api/x: access.GET is not a key this declaration reads',
    ])
  })
})
