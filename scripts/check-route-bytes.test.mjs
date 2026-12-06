import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import {
  ACCEPTED_CAP,
  baselineGuards,
  firstLoadBytes,
  regressions,
  routePathOf,
} from './check-route-bytes.mjs'

const GATE = join(dirname(fileURLToPath(import.meta.url)), 'check-route-bytes.mjs')

test('routePathOf drops route groups and keeps dynamic segments', () => {
  assert.equal(routePathOf('/app/page.tsx', '/app'), '/')
  assert.equal(routePathOf('/app/(marketing)/pricing/page.tsx', '/app'), '/pricing')
  assert.equal(routePathOf('/app/courses/[id]/page.tsx', '/app'), '/courses/[id]')
  assert.equal(routePathOf('/app/settings/privacy/page.tsx', '/app'), '/settings/privacy')
})

test('firstLoadBytes counts the entry and each imported chunk once', () => {
  const outputs = {
    'out/a.js': { bytes: 100, imports: [{ path: 'out/shared.js', kind: 'import-statement' }] },
    'out/shared.js': {
      bytes: 50,
      imports: [
        { path: 'out/common.js', kind: 'import-statement' },
        { path: 'out/a.js', kind: 'import-statement' },
      ],
    },
    'out/common.js': { bytes: 25, imports: [] },
    'out/lazy.js': { bytes: 999, imports: [] },
  }
  // `a` pulls shared -> common; the cycle back to `a` is counted once, and the
  // dynamically imported chunk is not part of first load.
  assert.equal(firstLoadBytes('/web/out/a.js', outputs, '/web'), 175)
})

test('regressions fails a route only past both tolerances', () => {
  const rows = [
    { route: '/big', bytes: 1000 * 1024 + 20 * 1024 },
    { route: '/small', bytes: 40 * 1024 + 9 * 1024 },
    { route: '/flat', bytes: 1000 * 1024 },
    { route: '/new-heavy', bytes: 4000 * 1024 },
    { route: '/new-light', bytes: 100 * 1024 },
  ]
  const baseline = { routes: { '/big': 1000 * 1024, '/small': 40 * 1024, '/flat': 1000 * 1024 } }
  const failures = regressions(rows, baseline, { pct: 2, kb: 8, newRouteKb: 3000 })
  // /big grew 20 KB, past the KB tolerance but not past 2% of 1000 KB -> passes.
  // /small grew 9 KB, past both -> fails.
  assert.deepEqual(
    failures.map((failure) => failure.route),
    ['/small', '/new-heavy'],
  )
})

test('a new route is held to the median, and an absolute ceiling still wins when set', () => {
  const rows = [
    { route: '/a', bytes: 5000 * 1024 },
    { route: '/b', bytes: 5100 * 1024 },
    { route: '/c', bytes: 5200 * 1024 },
    { route: '/new-normal', bytes: 5150 * 1024 },
    { route: '/new-huge', bytes: 6000 * 1024 },
  ]
  const baseline = { routes: { '/a': 5000 * 1024, '/b': 5100 * 1024, '/c': 5200 * 1024 } }
  // median 5100 KB + 2% = 5202 KB: /new-normal passes, /new-huge fails.
  assert.deepEqual(
    regressions(rows, baseline, { pct: 2, kb: 8 }).map((failure) => failure.route),
    ['/new-huge'],
  )
  // An explicit absolute ceiling replaces the median rule.
  assert.deepEqual(
    regressions(rows, baseline, { pct: 2, kb: 8, newRouteKb: 5300 }).map(
      (failure) => failure.route,
    ),
    ['/new-huge'],
  )
  assert.deepEqual(
    regressions(rows, baseline, { pct: 2, kb: 8, newRouteKb: 5000 }).map(
      (failure) => failure.route,
    ),
    ['/new-normal', '/new-huge'],
  )
})

test('an accepted route is held to its own accepted bytes and still fails past them', () => {
  const rows = [
    { route: '/accepted', bytes: 2400 * 1024 },
    { route: '/accepted-grown', bytes: 2600 * 1024 },
    { route: '/plain', bytes: 1000 * 1024 },
  ]
  const baseline = {
    routes: {
      '/accepted': 2300 * 1024,
      '/accepted-grown': 2400 * 1024,
      '/plain': 1000 * 1024,
    },
    accepted: {
      '/accepted': { bytes: 2400 * 1024, reason: 'stated debt' },
      '/accepted-grown': { bytes: 2400 * 1024, reason: 'stated debt' },
    },
    // Two entries here on purpose, so the cap does not mask what this test is about.
    acceptedCapReason: 'this fixture exercises two waivers at once',
  }
  // The accepted route sits at its own accepted number -> not a failure, and it does not
  // inherit its old recorded bytes. The one that grew past its accepted number fails.
  assert.deepEqual(
    regressions(rows, baseline, { pct: 2, kb: 8, cap: 2 }).map((failure) => failure.route),
    ['/accepted-grown'],
  )
})

test('the accepted map is capped, and the cap bites with or without a stated reason', () => {
  assert.equal(ACCEPTED_CAP, 25) // temporary, #3544 debt; returns to 0 with #3627
  const cap = 2 // the mechanism, exercised at a cap of two
  const rows = [
    { route: '/a', bytes: 1000 * 1024 },
    { route: '/b', bytes: 1000 * 1024 },
    { route: '/c', bytes: 1000 * 1024 },
  ]
  const routes = {
    '/a': 1000 * 1024,
    '/b': 1000 * 1024,
    '/c': 1000 * 1024,
  }
  const twoAccepted = {
    routes,
    accepted: {
      '/a': { bytes: 1000 * 1024, reason: 'one' },
      '/b': { bytes: 1000 * 1024, reason: 'two' },
    },
  }
  const threeAccepted = {
    routes,
    accepted: {
      '/a': { bytes: 1000 * 1024, reason: 'one' },
      '/b': { bytes: 1000 * 1024, reason: 'two' },
      '/c': { bytes: 1000 * 1024, reason: 'three' },
    },
  }
  // The mechanism at zero: a cap of zero fails any entry, whatever reason the entry states.
  assert.deepEqual(
    regressions(rows, twoAccepted, { pct: 2, kb: 8, cap: 0 }).map((failure) => failure.kind),
    ['accepted-cap-exceeded'],
  )
  // The shipped cap bites at its own number: ACCEPTED_CAP entries pass and one more fails. Written
  // against the constant rather than the literal 25, because #3627 takes the cap back to 0 and this
  // case has to stay true when it does. `rows` is empty so nothing but the cap can fail here.
  const atCap = {
    routes,
    accepted: Object.fromEntries(
      Array.from({ length: ACCEPTED_CAP }, (_, i) => [
        `/r${i}`,
        { bytes: 1000 * 1024, reason: `debt ${i}` },
      ]),
    ),
  }
  assert.deepEqual(regressions([], atCap, { pct: 2, kb: 8 }), [])
  assert.deepEqual(
    regressions(
      [],
      { ...atCap, accepted: { ...atCap.accepted, '/one-too-many': { bytes: 1024, reason: 'x' } } },
      { pct: 2, kb: 8 },
    ).map((failure) => failure.kind),
    ['accepted-cap-exceeded'],
  )
  // Two entries sit at the cap -> not a failure.
  assert.deepEqual(regressions(rows, twoAccepted, { pct: 2, kb: 8, cap }), [])
  // A third entry is a re-baseline with extra steps -> a failure.
  assert.deepEqual(
    regressions(rows, threeAccepted, { pct: 2, kb: 8, cap }).map((failure) => failure.kind),
    ['accepted-cap-exceeded'],
  )
  // A stated reason records why the cap sits where it does; it does not lift it. A cap that reports
  // a pass while it is exceeded is not a cap.
  assert.deepEqual(
    regressions(
      rows,
      {
        ...threeAccepted,
        acceptedCapReason: 'two routes share one cause and land in different PRs',
      },
      { pct: 2, kb: 8, cap },
    ).map((failure) => failure.kind),
    ['accepted-cap-exceeded'],
  )
})

test('a route that outgrows its accepted bytes names what pays the entry down', () => {
  const rows = [{ route: '/debt', bytes: 2600 * 1024 }]
  const baseline = {
    routes: { '/debt': 2400 * 1024 },
    accepted: {
      '/debt': {
        bytes: 2400 * 1024,
        reason: 'catalog tail',
        removal: 'the i18n split',
      },
    },
  }
  const [failure] = regressions(rows, baseline, { pct: 2, kb: 8, cap: 1 })
  assert.equal(failure.kind, 'accepted-route-grew')
  assert.equal(failure.removal, 'the i18n split')
})

/**
 * The gate has to be seen to fail. Every case above tests `regressions()` as a pure function, and a
 * pure function returning a list says nothing about whether the script exits non-zero, names the
 * route, or reads the baseline it claims to read. These run the real script, with the real bundler,
 * against a throwaway fixture app: grow a route past its recorded bytes and the gate must go red;
 * put the fixture back and the same command must go green again.
 */
function fixtureApp() {
  const root = mkdtempSync(join(tmpdir(), 'route-bytes-gate-'))
  const web = join(root, 'apps', 'web')
  const app = join(web, 'app')
  mkdirSync(join(app, 'heavy'), { recursive: true })
  mkdirSync(join(root, 'scripts'), { recursive: true })
  writeFileSync(
    join(web, 'tsconfig.json'),
    JSON.stringify({ compilerOptions: { jsx: 'react-jsx', target: 'ES2022', module: 'ESNext' } }),
  )
  writeFileSync(join(app, 'page.tsx'), 'export default function Page() {\n  return null\n}\n')
  writeFileSync(
    join(app, 'heavy', 'page.tsx'),
    "import { weight } from './weights'\n\nexport default function Page() {\n  return weight\n}\n",
  )
  return { root, weights: join(app, 'heavy', 'weights.ts') }
}

/** Real bytes: `weight` reads the string, so esbuild keeps it through minification. */
function writeWeights(path, kilobytes) {
  writeFileSync(
    path,
    `export const bulk = '${'x'.repeat(kilobytes * 1024)}'\nexport const weight = bulk.length\n`,
  )
}

function runGate(root, ...args) {
  return spawnSync(process.execPath, [GATE, ...args], {
    cwd: root,
    encoding: 'utf8',
    env: { ...process.env, ROUTE_BYTES_ROOT: root },
  })
}

test('the gate goes red on a route that grows past its recorded bytes, and green when it is restored', () => {
  const { root, weights } = fixtureApp()
  try {
    writeWeights(weights, 1)
    const recorded = runGate(root, '--write-baseline')
    assert.equal(recorded.status, 0, recorded.stderr)
    assert.match(recorded.stdout, /wrote .*route-bytes-baseline\.json with 2 route\(s\)/)

    // The change under review: one fixture route gets heavier.
    writeWeights(weights, 48)
    const red = runGate(root, '--strict')
    assert.equal(red.status, 1, `expected the gate to fail\n${red.stdout}`)
    assert.match(red.stdout, /FAIL \/heavy grew/)
    assert.match(red.stdout, /1 route\(s\) regressed/)

    // The fixture restored: same command, same baseline, must pass.
    writeWeights(weights, 1)
    const green = runGate(root, '--strict')
    assert.equal(green.status, 0, `expected the gate to pass\n${green.stdout}`)
    assert.match(green.stdout, /ok: no route grew past its recorded bytes/)
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})

test('baselineGuards fails an emptied baseline and a shrunk one, with the counts', () => {
  const rows = Array.from({ length: 30 }, (_, i) => ({ route: `/r${i}`, bytes: 1000 }))
  const full = { routes: Object.fromEntries(rows.map((r) => [r.route, 1000])) }
  assert.deepEqual(
    baselineGuards(
      rows,
      full,
      rows.map((r) => r.route),
    ),
    [],
  )

  const empty = baselineGuards(rows, { accepted: {} }, null)
  assert.equal(empty.length, 1)
  assert.deepEqual([empty[0].kind, empty[0].before, empty[0].after], ['baseline-empty', 0, 30])

  const kept = Object.fromEntries(rows.slice(0, 20).map((r) => [r.route, 1000]))
  const shrank = baselineGuards(
    rows,
    { routes: kept },
    rows.map((r) => r.route),
  )
  assert.deepEqual(
    shrank.map((f) => [f.kind, f.before, f.after, f.count]),
    [['baseline-shrank', 30, 20, 10]],
  )

  // a route removed from the tree is not a drop, and a handful of drops is tolerated
  const gone = rows.slice(0, 29)
  assert.deepEqual(
    baselineGuards(
      gone,
      { routes: Object.fromEntries(gone.map((r) => [r.route, 1])) },
      rows.map((r) => r.route),
    ),
    [],
  )
  const few = Object.fromEntries(rows.slice(0, 26).map((r) => [r.route, 1000]))
  assert.deepEqual(
    baselineGuards(
      rows,
      { routes: few },
      rows.map((r) => r.route),
    ),
    [],
  )
})
