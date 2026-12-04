// Tests scripts/ux-shots.mjs according to REL-2810 through REL-2815.
// Run: node --test scripts/ux-shots.test.mjs
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync, mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { tmpdir } from 'node:os'
import { test } from 'node:test'
import {
  DEFAULT_OUT,
  DEFAULT_BASE,
  WIDTHS,
  THEMES,
  discoverRoutes,
  routeSegments,
  selectRoutes,
  summaryLine,
  buildManifest,
  routeInventoryErrors,
  isLocalBaseUrl,
  isReadyResponse,
  waitUp,
  captureUxShots,
} from './ux-shots.mjs'

const tick = async () => new Promise((resolveTick) => setTimeout(resolveTick, 0))

test('uses a portable absolute default output and only allows loopback bases', () => {
  assert.equal(DEFAULT_BASE, 'http://localhost:3000')
  assert.equal(DEFAULT_OUT, resolve(tmpdir(), 'ux-shots'))
  assert.ok(isLocalBaseUrl('http://localhost:3000'))
  assert.ok(isLocalBaseUrl('https://127.0.0.1:8443'))
  assert.ok(!isLocalBaseUrl('https://example.com'))
  assert.ok(!isLocalBaseUrl('file:///tmp/page'))
})

const ROUTES = discoverRoutes()

test('routes are derived from the app tree, unique, with one deliberate 404', () => {
  const names = ROUTES.map(([, name]) => name)
  assert.equal(new Set(names).size, names.length)
  assert.equal(ROUTES.filter(([, name]) => name === '404').length, 1)
  assert.ok(ROUTES.some(([route, name]) => route === '' && name === 'dashboard'))
  assert.deepEqual(WIDTHS, [360, 1280])
  assert.deepEqual(THEMES, ['dark', 'light'])
  assert.equal(summaryLine(ROUTES), `${ROUTES.length} routes, ${ROUTES.length * 4} shots`)
})

test('dynamic segments get a sample value and groups, slots and optional catch-alls drop out', () => {
  assert.deepEqual(routeSegments(['invite', '[token]']), ['invite', 'sample'])
  assert.deepEqual(routeSegments(['(app)', 'tasks', '@modal']), ['tasks'])
  assert.deepEqual(routeSegments(['s', '[publicId]', '[[...path]]']), ['s', 'sample'])
})

test('selectRoutes takes named routes or an even subset that keeps the 404', () => {
  assert.deepEqual(
    selectRoutes(ROUTES, { only: ['review', '404'] }).map(([, n]) => n),
    ['review', '404'],
  )
  assert.throws(() => selectRoutes(ROUTES, { only: ['nope-nope'] }), /unknown routes/)
  const subset = selectRoutes(ROUTES, { limit: 12 })
  assert.equal(subset.length, 12)
  assert.ok(subset.some(([, n]) => n === '404'))
})

test('manifest rows carry sha, widths, themes and verdict; verdicts reset when the page changes', () => {
  const rows = [['review', 'review', null]]
  const first = buildManifest(rows, {
    previous: { routes: [{ route: 'review', sha: 'none', verdict: 'pass' }] },
  })
  assert.deepEqual(first.routes[0], {
    route: 'review',
    name: 'review',
    sha: 'none',
    widths: WIDTHS,
    themes: THEMES,
    verdict: 'pass',
  })
  const stale = buildManifest(rows, {
    previous: { routes: [{ route: 'review', sha: 'old', verdict: 'pass' }] },
  })
  assert.equal(stale.routes[0].verdict, 'unrun')
  assert.equal(
    buildManifest(rows, { results: { review: 'captured' } }).routes[0].verdict,
    'captured',
  )
})

test('route verification identifies pages missing from the app tree', (t) => {
  const root = mkdtempSync(join(tmpdir(), 'ux-route-test-'))
  t.after(() => rmSync(root, { recursive: true, force: true }))
  mkdirSync(join(root, 'settings'), { recursive: true })
  writeFileSync(join(root, 'settings/page.tsx'), 'export default function Page() {}')
  assert.deepEqual(
    routeInventoryErrors(
      [
        ['settings', 'settings'],
        ['missing-route', 'missing'],
        ['definitely-not-a-route', '404'],
      ],
      root,
    ),
    ['missing-route (missing) has no app page file'],
  )
})
test('readiness accepts only direct HTTP 200 at the requested origin', () => {
  assert.ok(
    isReadyResponse(
      { status: 200, redirected: false, url: 'http://localhost:3000/' },
      'http://localhost:3000/',
    ),
  )
  assert.ok(
    !isReadyResponse(
      { status: 200, redirected: true, url: 'http://localhost:3000/login' },
      'http://localhost:3000/',
    ),
  )
  assert.ok(
    !isReadyResponse(
      { status: 302, redirected: false, url: 'http://localhost:3000/' },
      'http://localhost:3000/',
    ),
  )
  assert.ok(
    !isReadyResponse(
      { status: 200, redirected: false, url: 'http://127.0.0.1:3000/' },
      'http://localhost:3000/',
    ),
  )
})

test('waitUp retries until direct success and rejects remote URLs before fetching', async () => {
  let now = 0
  let calls = 0
  const response = { status: 200, redirected: false, url: 'http://localhost:3000/' }
  const result = await waitUp('http://localhost:3000/', {
    now: () => now,
    sleep: async (ms) => {
      now += ms
    },
    fetchImpl: async () =>
      ++calls === 1
        ? { status: 302, redirected: false, url: 'http://localhost:3000/login' }
        : response,
  })
  assert.equal(result, response)
  assert.equal(calls, 2)
  let fetched = false
  await assert.rejects(
    () =>
      waitUp('https://example.com', {
        fetchImpl: async () => {
          fetched = true
        },
      }),
    /localhost/,
  )
  assert.equal(fetched, false)
})

test('waitUp times out with the base URL and does not sleep after the deadline', async () => {
  let now = 0
  await assert.rejects(
    () =>
      waitUp('http://localhost:3000', {
        timeoutMs: 500,
        now: () => now,
        sleep: async (ms) => {
          now += ms
        },
        fetchImpl: async () => ({ status: 503, redirected: false, url: 'http://localhost:3000/' }),
      }),
    /never returned HTTP 200.*localhost/,
  )
  assert.equal(now, 300)
})

test('capture writes outside repo, sets each theme and closes every resource on failure', async (t) => {
  const out = mkdtempSync(join(tmpdir(), 'ux-shots-test-'))
  t.after(() => rmSync(out, { recursive: true, force: true }))
  const events = []
  let launches = 0
  const contexts = []
  const chromiumImpl = {
    async launch() {
      launches++
      return {
        async newContext(options) {
          const context = {
            options,
            initArgs: [],
            async addInitScript(fn, arg) {
              this.initArgs.push(arg)
            },
            async newPage() {
              return {
                async goto(url) {
                  events.push(['goto', url])
                  return { status: 200 }
                },
                async waitForTimeout() {},
                async evaluate() {},
                async screenshot({ path }) {
                  events.push(['screenshot', path])
                },
              }
            },
            async close() {
              events.push(['context-close', options.viewport.width])
            },
          }
          contexts.push(context)
          return context
        },
        async close() {
          events.push(['browser-close'])
        },
      }
    },
  }
  const count = await captureUxShots({
    base: 'http://localhost:3000',
    out,
    chromiumImpl,
    routes: [
      ['', 'dashboard'],
      ['missing', 'page'],
    ],
    waitForServer: async () => {},
    validateRoutes: false,
  })
  assert.equal(count.count, 8)
  assert.deepEqual(
    contexts.map((context) => context.options.viewport.width),
    [360, 1280, 360, 1280],
  )
  assert.deepEqual(
    contexts.map((context) => context.initArgs[0]),
    ['dark', 'dark', 'light', 'light'],
  )
  assert.ok(events.some(([kind, path]) => kind === 'screenshot' && path.startsWith(out)))
  assert.equal(events.at(-1)[0], 'browser-close')

  const failureEvents = []
  const failed = await captureUxShots({
    base: 'http://localhost:3000',
    out,
    routes: [['', 'dashboard']],
    waitForServer: async () => {},
    validateRoutes: false,
    chromiumImpl: {
      async launch() {
        return {
          async newContext() {
            return {
              async addInitScript() {},
              async newPage() {
                return {
                  async goto() {
                    return { status: 500 }
                  },
                }
              },
              async close() {
                failureEvents.push('context')
              },
            }
          },
          async close() {
            failureEvents.push('browser')
          },
        }
      },
    },
  })
  assert.equal(failed.results.dashboard, 'failed')
  assert.deepEqual(
    failureEvents.filter((e) => e === 'browser'),
    ['browser'],
  )
  failureEvents.length = 0
  await assert.rejects(
    () =>
      captureUxShots({
        base: 'http://localhost:3000',
        out,
        routes: [['', 'dashboard']],
        waitForServer: async () => {},
        validateRoutes: false,
        chromiumImpl: {
          async launch() {
            return {
              async newContext() {
                return {
                  async addInitScript() {
                    throw new Error('HTTP 500')
                  },
                  async newPage() {
                    return {}
                  },
                  async close() {
                    failureEvents.push('context')
                  },
                }
              },
              async close() {
                failureEvents.push('browser')
              },
            }
          },
        },
      }),
    /HTTP 500/,
  )
  await tick()
  assert.deepEqual(failureEvents, ['context', 'browser'])
  assert.equal(launches, 1)
})

test('all configured non-404 route names have a page in the repository', () => {
  const appRoot = resolve(dirname(fileURLToPath(import.meta.url)), '../apps/web/app')
  assert.deepEqual(routeInventoryErrors(ROUTES, appRoot), [])
})
