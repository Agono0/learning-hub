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
  STATES,
  FIXTURES,
  pageProblem,
  parseSeeded,
  ROUTE_FORBID,
  seededQuery,
  discoverRoutes,
  routeSegments,
  selectRoutes,
  summaryLine,
  totalShots,
  shotName,
  stateUrl,
  seedArg,
  seedPage,
  buildManifest,
  routeInventoryErrors,
  stateInventoryErrors,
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
  assert.equal(summaryLine(ROUTES), `${ROUTES.length} routes, ${totalShots(ROUTES)} shots`)
  assert.ok(totalShots(ROUTES) > ROUTES.length * 4, 'states add shots to the plain sweep')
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

test('a row the run did not shoot keeps its verdict, states and sha; a shot row takes the run', () => {
  const rows = [['review', 'review', null]]
  const first = buildManifest(rows, {
    previous: { routes: [{ route: 'review', sha: 'none', verdict: 'pass', states: ['ar'] }] },
  })
  assert.deepEqual(first.routes[0], {
    route: 'review',
    name: 'review',
    sha: 'none',
    widths: WIDTHS,
    themes: THEMES,
    verdict: 'pass',
    states: ['ar'],
  })

  // The page changed since that verdict, but this run did not shoot the route. The row keeps its
  // verdict, its states and the sha of the page the verdict describes, so the render gate can see
  // that the page moved on instead of being told the row is about the new page.
  const untouched = buildManifest(rows, {
    previous: {
      routes: [{ route: 'review', sha: 'old', verdict: 'pass', states: ['ar'], reason: 'blocked' }],
    },
  })
  assert.equal(untouched.routes[0].verdict, 'pass')
  assert.equal(untouched.routes[0].sha, 'old')
  assert.deepEqual(untouched.routes[0].states, ['ar'])
  assert.equal(untouched.routes[0].reason, 'blocked')

  // A row the run did shoot takes the run's verdict and the page's current bytes, and stops being
  // an absence: the reason belongs to the row that had no picture.
  const shot = buildManifest(rows, {
    previous: { routes: [{ route: 'review', sha: 'old', verdict: 'unrun', reason: 'blocked' }] },
    results: { review: 'captured' },
  })
  assert.equal(shot.routes[0].verdict, 'captured')
  assert.equal(shot.routes[0].sha, 'none')
  assert.equal(shot.routes[0].reason, undefined)
})

test('a row keeps every width it was shot at, and records the widths the verdict covers', () => {
  const rows = [['dashboard', 'dashboard', null]]
  // dashboard was shot at 390 and 1280; this run shot it at 1280 only. The 390 is a width the row was
  // rendered at, so it stays declared: the generator's default list is not a filter over what happened
  // (#6650). But the verdict this run produced was taken at 1280 alone, and the row says that in
  // `shotWidths`, so nobody reads the 390 as covered by a verdict taken at 1280 (#7181).
  const afterShot = buildManifest(rows, {
    previous: {
      routes: [{ route: 'dashboard', sha: 'none', verdict: 'captured', widths: [390, 1280] }],
    },
    results: { dashboard: 'captured' },
    widths: [1280],
  })
  assert.deepEqual(afterShot.routes[0].widths, [390, 1280])
  assert.deepEqual(afterShot.routes[0].shotWidths, [1280])
  // A row this run did not shoot keeps what it declared, whole, and keeps the shot widths of the
  // capture its verdict still describes.
  const untouched = buildManifest(rows, {
    previous: {
      routes: [
        {
          route: 'dashboard',
          sha: 'none',
          verdict: 'pass',
          widths: [390, 1280],
          shotWidths: [390, 1280],
        },
      ],
    },
  })
  assert.deepEqual(untouched.routes[0].widths, [390, 1280])
  assert.deepEqual(untouched.routes[0].shotWidths, [390, 1280])
  // A row with nothing recorded starts from the widths this run used, and has no capture behind it.
  const fresh = buildManifest(rows, {})
  assert.deepEqual(fresh.routes[0].widths, WIDTHS)
  assert.deepEqual(fresh.routes[0].shotWidths, [])
})

test('a failed shot records its error on its own row and leaves the other rows alone', () => {
  const rows = [
    ['review', 'review', null],
    ['notes', 'notes', null],
  ]
  const built = buildManifest(rows, {
    previous: {
      routes: [
        { route: 'review', sha: 'none', verdict: 'unrun' },
        { route: 'notes', sha: 'keep', verdict: 'rendered', states: ['light'] },
      ],
    },
    results: { review: 'failed' },
    errors: { review: 'the route threw' },
  })
  const [review, notes] = built.routes
  assert.equal(review.verdict, 'failed')
  assert.equal(review.error, 'the route threw')
  assert.equal(notes.verdict, 'rendered', 'the row next to a failure is not rewritten')
  assert.equal(notes.sha, 'keep')
  assert.deepEqual(notes.states, ['light'])
})

test('manifest records the states a route was shot in, merged with carried-over ones', () => {
  const rows = [['settings', 'settings', null]]
  const merged = buildManifest(rows, {
    previous: {
      routes: [{ route: 'settings', sha: 'none', verdict: 'captured', states: ['e-ink'] }],
    },
    resultsStates: { settings: ['ar', 'reduced-motion'] },
  })
  assert.deepEqual(merged.routes[0].states, ['ar', 'e-ink', 'reduced-motion'])
  const fresh = buildManifest(rows, {})
  assert.deepEqual(fresh.routes[0].states, [])
})

test('shot names carry the theme, route, width and state', () => {
  assert.equal(shotName('settings', 360, 'light'), 'light-settings-360')
  assert.equal(shotName('settings', 360, 'light', 'ar'), 'light-settings-360-ar')
  assert.equal(
    shotName('settings', 1280, 'dark', 'reduced-motion'),
    'dark-settings-1280-reduced-motion',
  )
  // A state that replaces the theme (e-ink) is already named by the theme slot.
  assert.equal(shotName('settings', 360, 'e-ink', 'e-ink'), 'e-ink-settings-360')
})

test('stateUrl appends the state query to the route URL', () => {
  assert.equal(
    stateUrl('http://localhost:3000', 'practice', 'cardIds=101,102'),
    'http://localhost:3000/practice?cardIds=101,102',
  )
  assert.equal(stateUrl('http://localhost:3000/', 'settings'), 'http://localhost:3000/settings')
})

test('seedArg writes the locale as JSON, aims e-ink through lh-theme, and merges fixture rules', () => {
  const arabic = seedArg('light', { state: { state: 'ar', locale: 'ar' } })
  assert.equal(arabic.storage['language.locale'], JSON.stringify('ar'))
  assert.equal(arabic.dir, 'rtl')
  assert.equal(arabic.theme, 'light')
  const eInk = seedArg('dark', { state: { state: 'e-ink', theme: 'e-ink' } })
  assert.equal(eInk.storage['lh-theme'], 'e-ink')
  assert.equal(eInk.theme, 'e-ink')
  assert.equal(eInk.eInk, true)
  const seeded = seedArg('dark', {
    fixture: { fetch: [{ match: '/api/public/pages/', body: {} }], storage: { 'lh-x': '1' } },
    state: { state: 'card', fetch: [{ match: '/api/review/practice', body: {} }] },
  })
  assert.equal(seeded.storage['lh-x'], '1')
  assert.deepEqual(
    seeded.fetch.map((rule) => rule.match),
    ['/api/public/pages/', '/api/review/practice'],
  )
})

test('STATES and FIXTURES only name routes in the inventory, with file-safe labels', () => {
  assert.deepEqual(stateInventoryErrors(ROUTES), [])
  assert.deepEqual(
    stateInventoryErrors(
      ROUTES,
      { 'no-such-route': [{ state: 'x' }], settings: [{ query: 'panel=shelf' }] },
      { 'also-missing': {} },
    ),
    [
      'STATES.no-such-route has no route in the inventory',
      'STATES.settings has a state with no label',
      'FIXTURES.also-missing has no route in the inventory',
    ],
  )
})

test('state shots use their own context for media features and name files for the state', async (t) => {
  const out = mkdtempSync(join(tmpdir(), 'ux-shots-state-test-'))
  t.after(() => rmSync(out, { recursive: true, force: true }))
  const contexts = []
  const shots = []
  const chromiumImpl = {
    async launch() {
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
                async goto() {
                  return { status: 200 }
                },
                async waitForTimeout() {},
                async evaluate(fn) {
                  return String(fn).includes('innerText') ? 'page text' : undefined
                },
                async screenshot({ path }) {
                  shots.push(path)
                },
              }
            },
            async close() {},
          }
          contexts.push(context)
          return context
        },
        async close() {},
      }
    },
  }
  const { resultsStates } = await captureUxShots({
    base: 'http://localhost:3000',
    out,
    chromiumImpl,
    routes: [['settings', 'settings']],
    widths: [360],
    themes: ['light'],
    statesTable: {
      settings: [
        { state: 'e-ink', theme: 'e-ink' },
        { state: 'reduced-motion', media: 'reduce' },
        { state: 'ar', locale: 'ar' },
      ],
    },
    waitForServer: async () => {},
    validateRoutes: false,
  })
  const names = shots.map((path) => path.split('/').pop())
  assert.ok(names.includes('light-settings-360.png'))
  assert.ok(names.includes('e-ink-settings-360.png'))
  assert.ok(names.includes('light-settings-360-reduced-motion.png'))
  assert.ok(names.includes('light-settings-360-ar.png'))
  // The reduced-motion shot ran in a context with the media feature; the ar seed carries the
  // JSON-encoded locale.
  assert.ok(contexts.some((context) => context.options.reducedMotion === 'reduce'))
  assert.ok(
    contexts.some((context) =>
      context.initArgs.some((arg) => arg?.storage?.['language.locale'] === JSON.stringify('ar')),
    ),
  )
  assert.deepEqual(resultsStates.settings.sort(), ['ar', 'e-ink', 'reduced-motion'])
})

test('a theme-overriding state shoots once per width, not once per theme', async (t) => {
  const out = mkdtempSync(join(tmpdir(), 'ux-shots-eink-test-'))
  t.after(() => rmSync(out, { recursive: true, force: true }))
  const shots = []
  const chromiumImpl = {
    async launch() {
      return {
        async newContext() {
          return {
            async addInitScript() {},
            async newPage() {
              return {
                async goto() {
                  return { status: 200 }
                },
                async waitForTimeout() {},
                async evaluate(fn) {
                  return String(fn).includes('innerText') ? 'page text' : undefined
                },
                async screenshot({ path }) {
                  shots.push(path)
                },
              }
            },
            async close() {},
          }
        },
        async close() {},
      }
    },
  }
  await captureUxShots({
    base: 'http://localhost:3000',
    out,
    chromiumImpl,
    routes: [['settings', 'settings']],
    widths: [360],
    themes: ['dark', 'light'],
    statesTable: { settings: [{ state: 'e-ink', theme: 'e-ink' }] },
    waitForServer: async () => {},
    validateRoutes: false,
  })
  const names = shots.map((path) => path.split('/').pop())
  assert.equal(names.filter((name) => name === 'e-ink-settings-360.png').length, 1)
  assert.equal(shots.length, 3) // dark, light, and one e-ink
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
                async evaluate(fn) {
                  return String(fn).includes('innerText') ? 'page text' : undefined
                },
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

test('RV-4/RV-5 states: sitting mid-timer, print sheet PDF, numeric book id', () => {
  const sitting = STATES['exam-sim-sitting']
  assert.deepEqual(
    sitting.map((s) => s.state),
    ['mid-timer', 'mid-timer-reduced-motion'],
  )
  assert.equal(sitting[1].media, 'reduce')
  assert.equal(sitting[0].query, 'attempt=1')
  assert.equal(STATES.print[0].pdf, true)
  assert.equal(STATES['reading-book-sample'][0].path, 'reading/book/1')
  assert.equal(
    stateUrl('http://localhost:3000', STATES['reading-book-sample'][0].path, ''),
    'http://localhost:3000/reading/book/1',
  )
})

test('a pdf state writes a PDF under print media next to the PNG, and a path state loads that path', async (t) => {
  const out = mkdtempSync(join(tmpdir(), 'ux-shots-pdf-test-'))
  t.after(() => rmSync(out, { recursive: true, force: true }))
  const gotos = []
  const files = []
  const media = []
  const chromiumImpl = {
    async launch() {
      return {
        async newContext() {
          return {
            async addInitScript() {},
            async newPage() {
              return {
                async goto(url) {
                  gotos.push(url)
                  return { status: 200 }
                },
                async waitForTimeout() {},
                async evaluate(fn) {
                  return String(fn).includes('innerText') ? 'page text' : undefined
                },
                async emulateMedia({ media: m }) {
                  media.push(m)
                },
                async screenshot({ path }) {
                  files.push(path)
                },
                async pdf({ path }) {
                  files.push(path)
                },
              }
            },
            async close() {},
          }
        },
        async close() {},
      }
    },
  }
  await captureUxShots({
    base: 'http://localhost:3000',
    out,
    chromiumImpl,
    routes: [
      ['print', 'print'],
      ['reading/book/sample', 'reading-book-sample'],
    ],
    widths: [1280],
    themes: ['light'],
    statesTable: {
      print: [{ state: 'sheet', query: 'deckId=1', pdf: true }],
      'reading-book-sample': [{ state: 'numeric-id', path: 'reading/book/1' }],
    },
    waitForServer: async () => {},
    validateRoutes: false,
  })
  const names = files.map((f) => f.split('/').pop())
  assert.ok(names.includes('light-print-1280-sheet.png'))
  assert.ok(names.includes('light-print-1280-sheet.pdf'))
  assert.ok(!names.some((n) => n.endsWith('light-print-1280.pdf')))
  assert.deepEqual(media, ['print', 'screen'])
  assert.ok(gotos.includes('http://localhost:3000/print?deckId=1'))
  assert.ok(gotos.includes('http://localhost:3000/reading/book/1'))
})

test('a fetch stub body turns @now tokens into ISO times at request time', async () => {
  const saved = { fetch: globalThis.fetch, localStorage: globalThis.localStorage }
  const store = new Map()
  globalThis.localStorage = { setItem: (k, v) => store.set(k, v) }
  const hadWindow = 'window' in globalThis
  globalThis.window = globalThis
  const hadDocument = 'document' in globalThis
  globalThis.document = { documentElement: null }
  try {
    seedPage({
      theme: 'light',
      fetch: [
        { match: '/api/x', body: { endsAt: '@now+1800000', startedAt: '@now-1800000', keep: 'a' } },
      ],
    })
    const before = Date.now()
    const body = await (await globalThis.fetch('/api/x')).json()
    const ends = Date.parse(body.endsAt)
    assert.ok(ends >= before + 1_800_000 - 50 && ends <= Date.now() + 1_800_000 + 50)
    assert.ok(Date.parse(body.startedAt) < before)
    assert.equal(body.keep, 'a')
  } finally {
    globalThis.fetch = saved.fetch
    globalThis.localStorage = saved.localStorage
    if (!hadWindow) delete globalThis.window
    if (!hadDocument) delete globalThis.document
  }
})

test('RV-7: the scroll-reveal routes carry reduced-motion, and palace-3d a scrolled state', () => {
  for (const name of ['canvas', 'palace-3d', 'palace', 'graph', 'curriculum']) {
    assert.ok(
      STATES[name].some((state) => state.state === 'reduced-motion' && state.media === 'reduce'),
      `${name} needs a reduced-motion state`,
    )
  }
  const scrolled = STATES['palace-3d'].find((state) => state.state === 'scrolled')
  assert.ok(scrolled && scrolled.scroll > 0 && scrolled.scroll <= 1)
  assert.equal(shotName('palace-3d', 360, 'dark', 'scrolled'), 'dark-palace-3d-360-scrolled')
})

test('a seeded run carries the seeded ids and forbids the empty states the catalogs print', () => {
  const seeded = parseSeeded('{"courseId":9001,"lessonId":9003}')
  assert.equal(seededQuery('courses-lesson', seeded), 'id=9003')
  assert.equal(seededQuery('courses-course', seeded), 'id=9001')
  assert.equal(seededQuery('courses', seeded), '')
  assert.equal(seededQuery('courses-lesson', undefined), '')
  assert.throws(() => parseSeeded('{"courseId":9001}'), /lessonId/)
  assert.ok(ROUTE_FORBID.courses.includes('Start in one click with the built-in starter library'))
  assert.deepEqual(ROUTE_FORBID['courses-lesson'], ['No lesson selected'])
  assert.deepEqual(ROUTE_FORBID['courses-course'], ['No course selected'])
  assert.deepEqual(ROUTE_FORBID.curriculum, ['No courses yet. Generate one.'])
})

test('a shot of the pairing gate or an empty state is a problem, not a capture', () => {
  assert.match(pageProblem('Pair this browser\nPairing code'), /Pair this browser/)
  assert.match(pageProblem('   '), /empty/)
  assert.match(
    pageProblem('Lessons\nNo lesson selected', ['No lesson selected']),
    /No lesson selected/,
  )
  assert.equal(pageProblem('Newton first law\nLesson 1 of 11', ['No lesson selected']), null)
})

function fakeChromium(bodyText, seen = {}) {
  const page = {
    goto: async (url) => {
      ;(seen.urls ??= []).push(url)
      return { status: 200 }
    },
    evaluate: async (fn) => {
      const src = String(fn)
      return src.includes('innerText') ? bodyText : undefined
    },
    waitForTimeout: async () => {},
    screenshot: async ({ path }) => {
      seen.shots = (seen.shots ?? 0) + 1
      seen.last = path
    },
  }
  return {
    launch: async () => ({
      newContext: async (options) => {
        seen.storageState = options.storageState
        return { addInitScript: async () => {}, newPage: async () => page, close: async () => {} }
      },
      close: async () => {},
    }),
  }
}

test('a run whose every page is the pairing gate fails its routes, and a real page captures', async () => {
  const routes = [['courses', 'courses']]
  const base = {
    routes,
    widths: [360],
    themes: ['dark'],
    statesTable: {},
    fixtures: {},
    waitForServer: async () => {},
    validateRoutes: false,
    out: '/tmp/ux-shots-gate-test',
  }
  const gate = await captureUxShots({ ...base, chromiumImpl: fakeChromium('Pair this browser') })
  assert.equal(gate.results.courses, 'failed')
  const seen = {}
  const page = await captureUxShots({
    ...base,
    chromiumImpl: fakeChromium('Courses\nPhysics 101', seen),
    storageState: '/tmp/owner.json',
  })
  assert.equal(page.results.courses, 'captured')
  assert.equal(seen.storageState, '/tmp/owner.json')
})

test('a seeded run shoots the seeded ids, and fails a page that still says it has nothing', async () => {
  const base = {
    routes: [
      ['courses/lesson', 'courses-lesson'],
      ['courses/course', 'courses-course'],
    ],
    widths: [360],
    themes: ['dark'],
    statesTable: {},
    fixtures: {},
    waitForServer: async () => {},
    validateRoutes: false,
    out: '/tmp/ux-shots-seeded-test',
    seeded: { courseId: 9001, lessonId: 9003 },
  }
  const empty = await captureUxShots({ ...base, chromiumImpl: fakeChromium('No lesson selected') })
  assert.equal(empty.results['courses-lesson'], 'failed')
  const seen = {}
  const real = await captureUxShots({
    ...base,
    chromiumImpl: fakeChromium('Newton first law\nLesson 3 of 5', seen),
  })
  assert.equal(real.results['courses-lesson'], 'captured')
  assert.ok(seen.urls.some((u) => u.endsWith('/courses/lesson?id=9003')))
  assert.ok(seen.urls.some((u) => u.endsWith('/courses/course?id=9001')))
})

test('one throwing route fails its own row, records the error, and the pass carries on', async (t) => {
  const out = mkdtempSync(join(tmpdir(), 'ux-shots-isolation-'))
  t.after(() => rmSync(out, { recursive: true, force: true }))
  let pages = 0
  const chromiumImpl = {
    async launch() {
      return {
        async newContext() {
          return {
            async addInitScript() {},
            async newPage() {
              pages++
              return {
                async goto(url) {
                  if (url.includes('/broken')) throw new Error('the route threw')
                  return { status: 200 }
                },
                async waitForTimeout() {},
                async evaluate(fn) {
                  return String(fn).includes('innerText') ? 'page text' : undefined
                },
                async screenshot() {},
                async close() {},
              }
            },
            async close() {},
          }
        },
        async close() {},
      }
    },
  }
  const result = await captureUxShots({
    base: 'http://localhost:3000',
    out,
    routes: [
      ['broken', 'broken', null],
      ['fine', 'fine', null],
    ],
    widths: [360],
    themes: ['dark'],
    statesTable: {},
    fixtures: {},
    waitForServer: async () => {},
    validateRoutes: false,
    chromiumImpl,
  })
  assert.equal(result.results.broken, 'failed', 'the route that threw fails its own row')
  assert.equal(result.errors.broken, 'the route threw', 'and the row can say why')
  assert.equal(result.results.fine, 'captured', 'the route after it still captures')
  assert.ok(pages >= 2, 'the failure replaced the shared page instead of poisoning it')
})
