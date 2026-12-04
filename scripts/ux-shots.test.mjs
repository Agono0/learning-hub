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
  ROUTES,
  LIGHT_PAGES,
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

test('the route inventory is unique and has a deliberate missing route', () => {
  const names = ROUTES.map(([, name]) => name)
  assert.equal(new Set(names).size, names.length)
  assert.ok(ROUTES.some(([route, name]) => route === 'definitely-not-a-route' && name === '404'))
  assert.deepEqual(
    [...LIGHT_PAGES],
    [
      'dashboard',
      'review',
      'settings',
      'decks',
      'reading',
      'reading-studio',
      'reading-lists',
      'reading-split',
      'reading-tools',
      'reading-highlights',
      'reading-book',
      'scene',
    ],
  )
})

test('the eight reading and scene routes are listed, and every light page is a listed route', () => {
  const eight = [
    ['reading', 'reading'],
    ['reading/studio', 'reading-studio'],
    ['reading/lists', 'reading-lists'],
    ['reading/split', 'reading-split'],
    ['reading/tools', 'reading-tools'],
    ['reading/highlights', 'reading-highlights'],
    ['reading/book/[id]', 'reading-book'],
    ['scene', 'scene'],
  ]
  for (const [route, name] of eight) {
    assert.ok(
      ROUTES.some(([r, n]) => r === route && n === name),
      name,
    )
    assert.ok(LIGHT_PAGES.has(name), name)
  }
  const names = new Set(ROUTES.map(([, name]) => name))
  for (const light of LIGHT_PAGES) assert.ok(names.has(light), light)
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
  assert.equal(count, 5)
  assert.deepEqual(
    contexts.map((context) => context.options.viewport.width),
    [1440, 1440, 390],
  )
  assert.deepEqual(
    contexts.map((context) => context.initArgs[0]),
    ['dark', 'light', 'dark'],
  )
  assert.ok(events.some(([kind, path]) => kind === 'screenshot' && path.startsWith(out)))
  assert.equal(events.at(-1)[0], 'browser-close')

  const failureEvents = []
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
