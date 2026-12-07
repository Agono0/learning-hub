/**
 * Every API route either requires a principal or is declared public, and nothing else.
 *
 * The batch tests cover one area each. This one covers the tree, because the 34 holes those
 * batches closed were all added the same way: a route written in a hurry with no session read and
 * nothing to catch it. The declaration already exists — `PUBLIC_ROUTES` in core, with a reason per
 * route — so this test enforces it rather than inventing a second mechanism.
 *
 * For each `route.ts` under `app/api` that is not declared public, the shim's handler is imported and
 * every exported method is called with no credentials. Anything but a 401 fails, whatever the
 * handler's imports say. A route that cannot answer at all anonymously because it throws is a
 * failure too, not a pass: an exception is not a refusal.
 */
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { PUBLIC_ROUTES, isPublicRoute } from '@learning-hub/core/permissions/guard'
import baseline from './fixtures/routes-without-principal.json'
import publicMethods from './fixtures/public-route-methods.json'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-every-route-')), 'api.db')

const here = dirname(fileURLToPath(import.meta.url))
const APP = resolve(here, '../app')
const API = join(APP, 'api')
const METHODS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'] as const

type Handler = (req: Request, ctx?: unknown) => Promise<Response>

function routeFiles(dir = API, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name)
    if (statSync(p).isDirectory()) routeFiles(p, out)
    else if (name === 'route.ts') out.push(p)
  }
  return out
}

/** The handler module a shim re-exports, as a specifier this file can import. */
function handlerOf(file: string): string {
  const source = readFileSync(file, 'utf8')
  const marker = "from '@/server/handlers/"
  const at = source.indexOf(marker)
  if (at < 0) throw new Error(`${relative(APP, file)} is not a shim over @/server/handlers`)
  const rest = source.slice(at + marker.length)
  const target = rest.slice(0, rest.indexOf("'"))
  return `@/server/handlers/${target}`
}

const params: Record<string, string> = {
  id: '1',
  rowId: '1',
  version: '1',
  suggestionId: '1',
  requestId: '1',
  guestId: '1',
  blockId: '1',
  commentId: '1',
  token: '1',
  publicId: '1',
  handle: 'a',
  slug: 'a',
}
const ctx = { params: Promise.resolve(params) }

function urlOf(path: string): string {
  return `http://localhost/${path.replace(/\[([A-Za-z]+)\]/g, (_all, name: string) => params[name] ?? '1')}`
}

const ROUTES = routeFiles()
  .map((file) =>
    relative(APP, file)
      .split('\\')
      .join('/')
      .replace(/\/route\.ts$/, ''),
  )
  .sort()

/**
 * The routes that answer an unauthenticated caller today, captured at the commit that added this
 * test: 119 served a 200, 69 a 400 and 33 a 404 before identity. It can only shrink. A route that
 * fails and is not listed is a new hole and fails the suite; a listed route that now refuses must
 * be removed from the list, so the file cannot drift into a place where old holes hide.
 */
const OWNER_SCOPED: Record<string, string> = baseline.owner_scoped
const KNOWN = new Set<string>([
  ...baseline.open,
  ...baseline.parameter_first,
  ...Object.keys(OWNER_SCOPED),
])

/**
 * The routes this file does not exercise, and the declaration it is supposed to equal.
 *
 * `isPublicRoute` is the skip predicate, so the two sets are equal by construction today. Asserting
 * it is still worth a line: the day the skip is narrowed or widened by something else - a prefix, a
 * hardcoded list, a second mechanism - the sets stop matching and the suite says so, instead of
 * quietly testing fewer routes than its name claims.
 *
 * The declarations outside `app/api` are named, not filtered away. This test walks `app/api`, so a
 * declaration anywhere else would be invisible to it: the skip set would still equal the api/ keys,
 * every assertion would pass, and a route could become public by being added to `PUBLIC_ROUTES`
 * under a path this file never looks at. `share-target` is the one today (Next refuses a route
 * handler and a page at the same path, so it lives at `app/capture/share-target`); a second entry
 * fails until someone writes both this list and the test named beside it.
 */
const SKIPPED = ROUTES.filter((path) => isPublicRoute(path))
const DECLARED = Object.keys(PUBLIC_ROUTES).sort()
const DECLARED_IN_TREE = DECLARED.filter((path) => path.startsWith('api/'))
const DECLARED_OUTSIDE_API: Record<string, string> = {
  'capture/share-target': 'capture-share-target-route.test.ts',
}
const DECLARED_ELSEWHERE = DECLARED.filter((path) => !path.startsWith('api/'))

/**
 * The method surface recorded for every public route, measured when this file was written.
 *
 * A reason is free text that nothing compares with a handler (#3476), so the one thing this file can
 * check about a declared route without inventing a `writes` field is its shape: a public route that
 * grows a POST is a new unauthenticated write surface, and it has to show up in a diff here before
 * it can ship. The record is exact, not a ceiling - a method that disappears fails too.
 */
const RECORDED: Record<string, string[]> = publicMethods.routes

describe('every API route requires a principal or is declared public', () => {
  it('found the tree', () => {
    expect(ROUTES.length).toBeGreaterThan(600)
  })

  it('gives every declared public route a reason', () => {
    const declared = Object.entries(PUBLIC_ROUTES)
    expect(declared.length, 'some routes are declared public').toBeGreaterThan(0)
    for (const [path, reason] of declared) {
      expect(reason.length, `${path} carries a reason`).toBeGreaterThan(40)
      // Both sets: a declaration outside app/api still has to be a route in the tree, and the one
      // that is gets its own coverage from the test named in DECLARED_OUTSIDE_API below.
      expect(existsSync(join(APP, `${path}/route.ts`)), `${path} exists in the tree`).toBe(true)
    }
  })

  it('names every declaration outside app/api, and the test that covers it', () => {
    expect(DECLARED_ELSEWHERE, 'a declaration outside app/api is named here').toEqual(
      Object.keys(DECLARED_OUTSIDE_API).sort(),
    )
    for (const [path, testFile] of Object.entries(DECLARED_OUTSIDE_API)) {
      const source = readFileSync(join(here, testFile), 'utf8')
      expect(source.includes(path), `${testFile} covers ${path}`).toBe(true)
    }
  })

  it('records the method surface of every public route, and only those', () => {
    expect(Object.keys(RECORDED).sort(), 'one record per declaration').toEqual(DECLARED)
  })

  it('gives every owner-scoped route a reason and the seam it resolves through', () => {
    for (const [path, reason] of Object.entries(OWNER_SCOPED)) {
      expect(reason.length, `${path} carries a reason`).toBeGreaterThan(40)
      const source = readFileSync(join(APP, `${path}/route.ts`), 'utf8')
      const handler = handlerOf(join(APP, `${path}/route.ts`))
      const module = readFileSync(
        join(
          here,
          '..',
          'src',
          'server',
          'handlers',
          `${handler.replace('@/server/handlers/', '')}.ts`,
        ),
        'utf8',
      )
      // The disposition is only true while the route goes through the seam the reason names.
      expect(module.includes("from '../access'"), `${path} imports the nearby access seam`).toBe(
        true,
      )
      expect(module.includes('requirePrincipal(req)'), `${path} calls the seam`).toBe(true)
      expect(source.includes('@/server/handlers/'), `${path} is a shim`).toBe(true)
    }
  })

  it('skips exactly the routes the declaration names, in both directions', () => {
    // Every skipped route is declared, and every declared route under app/api is skipped: a route
    // that went public without a declaration, or a declaration the loop no longer reaches, fails in
    // one direction or the other.
    expect(SKIPPED).toEqual(DECLARED_IN_TREE)
  })

  it('lists no route that has since started refusing', () => {
    const now = new Set(ROUTES)
    const gone = [...KNOWN].filter((p) => !now.has(p))
    expect(gone, 'these routes no longer exist; delete their baseline lines').toEqual([])
  })

  // The public routes are exercised too, and for the one claim their declaration makes: that this
  // route answers a caller with no credentials. Skipping them left the part of the tree where a
  // mistake is reachable without an account outside the test that names it.
  for (const path of SKIPPED) {
    it(`${path} answers an anonymous caller, as its declaration says`, async () => {
      const file = join(APP, `${path}/route.ts`)
      const mod = (await import(/* @vite-ignore */ handlerOf(file))) as unknown as Record<
        string,
        Handler | undefined
      >
      const methods = METHODS.filter((m) => typeof mod[m] === 'function')
      expect(methods.length, `${path} exports a method`).toBeGreaterThan(0)
      // The surface first: a public route that gained a method is a new unauthenticated surface, and
      // the failure has to say so rather than only failing the 401 assertion below for a POST.
      expect([...methods].sort(), `${path} exports the recorded method surface`).toEqual(
        RECORDED[path],
      )
      const statuses: number[] = []
      for (const method of methods) {
        const req = new Request(urlOf(path), {
          method,
          headers: {
            host: 'localhost',
            'sec-fetch-site': 'same-origin',
            'content-type': 'application/json',
          },
          body: method === 'GET' || method === 'DELETE' ? undefined : JSON.stringify({}),
        })
        const res = await mod[method]!(req, ctx)
        statuses.push(res.status)
      }
      // The declaration is what is asserted, not the answer: 404, 400, 429 and 503 are all answers
      // a public route may give an anonymous caller. 401 is not - it says this route does require a
      // principal, which would make its entry in PUBLIC_ROUTES a false claim.
      expect(statuses, `${path} is declared public but demands a principal`).not.toContain(401)
    })
  }

  for (const path of ROUTES) {
    if (isPublicRoute(path)) continue
    const known = KNOWN.has(path)
    it(`${path} ${known ? 'still answers an unidentified caller (known)' : 'refuses an unauthenticated caller'}`, async () => {
      const file = join(APP, `${path}/route.ts`)
      const mod = (await import(/* @vite-ignore */ handlerOf(file))) as unknown as Record<
        string,
        Handler | undefined
      >
      const methods = METHODS.filter((m) => typeof mod[m] === 'function')
      const statuses: number[] = []
      expect(methods.length, `${path} exports a method`).toBeGreaterThan(0)
      for (const method of methods) {
        const req = new Request(urlOf(path), {
          method,
          headers: {
            host: 'localhost',
            'sec-fetch-site': 'same-origin',
            'content-type': 'application/json',
          },
          body: method === 'GET' || method === 'DELETE' ? undefined : JSON.stringify({}),
        })
        const res = await mod[method]!(req, ctx)
        statuses.push(res.status)
        if (!known) expect(res.status, `${method} ${path}`).toBe(401)
      }
      if (known) {
        // Listed: the only assertion is that it is still not a refusal on every method, so a fix
        // shows up as a failure telling you to delete the line rather than passing silently.
        expect(
          statuses.some((s) => s !== 401),
          `${path} now refuses on every method; delete its baseline line`,
        ).toBe(true)
      }
    })
  }
})
