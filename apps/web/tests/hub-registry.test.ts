/**
 * Guards the "one codebase, two runtimes" contract: every method exported by
 * an app/api/** route shim (served by Next.js in the browser) must also be
 * registered in the hub worker's static registry (served in-webview under
 * Tauri). A new API route without registry coverage fails here, not on a
 * user's phone.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative, resolve, sep } from 'node:path'
import { describe, expect, it } from 'vitest'
import { findProblems, loadTree } from '../../../scripts/check-hub-registry.mjs'
import { HUB_METHODS, matchRoute, registeredRoutes } from '@/hub/handlers-registry'

const API_DIR = resolve(__dirname, '../app/api')
const HANDLERS_DIR = resolve(__dirname, '../src/server/handlers')

function routeFiles(dir: string): string[] {
  const out: string[] = []
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry)
    if (statSync(full).isDirectory()) out.push(...routeFiles(full))
    else if (entry === 'route.ts') out.push(full)
  }
  return out
}

/** Methods a route shim exports, read from source (no Next runtime needed). */
function exportedMethods(file: string): string[] {
  const src = readFileSync(file, 'utf8')
  return HUB_METHODS.filter((m) =>
    new RegExp(
      `export\\s+(?:const|async\\s+function|function)\\s+${m}\\b|export\\s*\\{[^}]*\\b${m}\\b`,
    ).test(src),
  )
}

describe('hub handler registry', () => {
  const files = routeFiles(API_DIR)

  it('finds the API route tree', () => {
    expect(files.length).toBeGreaterThan(50)
  })

  it('registers every method of every app/api route', () => {
    const registered = new Set(registeredRoutes().map((r) => `${r.method} ${r.path}`))
    const missing: string[] = []
    for (const file of files) {
      const rel = relative(API_DIR, file).split(sep).slice(0, -1).join('/')
      const path = '/api/' + rel
      for (const method of exportedMethods(file)) {
        if (!registered.has(`${method} ${path}`)) missing.push(`${method} ${path}`)
      }
    }
    expect(missing).toEqual([])
  })

  it('has a Next.js shim for every registered handler method (web target)', () => {
    // The reverse direction: a handler registered for the native hub but with no
    // app/api shim works in Tauri yet 404s in the browser.
    const shimmed = new Set<string>()
    for (const file of files) {
      const rel = relative(API_DIR, file).split(sep).slice(0, -1).join('/')
      for (const method of exportedMethods(file)) shimmed.add(`${method} /api/${rel}`)
    }
    const missing = registeredRoutes()
      .map((r) => `${r.method} ${r.path}`)
      .filter((key) => !shimmed.has(key))
    expect(missing).toEqual([])
  })

  /**
   * The direction that was missing, and the one that let `tasks/trash/restore` ship unreachable: a
   * handler file under `src/server/handlers/**` that the registry never imports, or imports and
   * never adds, exists, typechecks and passes its own test while no request can reach it in either
   * runtime. The two tests above walk `app/api`; a handler with no shim is invisible to both.
   */
  /**
   * The direction that was missing, and the one that let `tasks/trash/restore` ship unreachable: a
   * handler module under `src/server/handlers/**` that the registry never imports, or imports and
   * never adds, exists, typechecks and passes its own test while no request can reach it in either
   * runtime. The two tests above walk `app/api`; a handler with no shim is invisible to both.
   *
   * This runs the same code as `scripts/check-hub-registry.mjs` rather than a second copy of the
   * rule, so the two cannot drift: a handler is any module exporting an HTTP method (not only a
   * file called route.ts), and a handler whose route file lives outside `app/api` is a category
   * (`non-api-route`), not an exemption.
   */
  it('imports every handler module and registers every import', () => {
    const tree = loadTree(resolve(__dirname, '../../..'))
    expect(tree.handlers.length).toBeGreaterThan(0)
    expect(findProblems(tree)).toEqual([])
    const unregistered = tree.handlers
      .filter((h): h is NonNullable<typeof h> => h !== null)
      .filter(
        (h) =>
          !tree.nonApiRouted.has(h.rel) && !tree.registry.includes(`/server/handlers/${h.rel}`),
      )
    expect(unregistered.map((h) => h.rel)).toEqual([])
  })

  it('prefers literal segments over dynamic ones', () => {
    const literal = matchRoute('POST', '/api/cards/bullet')
    expect(literal?.params).toEqual({})
    const dynamic = matchRoute('GET', '/api/cards/42')
    expect(dynamic?.params).toEqual({ id: '42' })
  })

  it('serves HEAD via GET and rejects non-/api paths', () => {
    expect(matchRoute('HEAD', '/api/decks')).not.toBeNull()
    expect(matchRoute('GET', '/decks')).toBeNull()
    expect(matchRoute('GET', '/api/does-not-exist')).toBeNull()
  })
})
