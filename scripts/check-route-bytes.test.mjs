import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import {
  ACCEPTED_CAP,
  baselineGuards,
  baselineSlack,
  exitCodeFor,
  firstLoadBytes,
  paidDownEntries,
  pressureOf,
  regressions,
  shrinkGuardNotRun,
  routePathOf,
  totalDrift,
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

test('totalDrift sums only the routes the baseline records, and states the drift it sees', () => {
  const rows = [
    { route: '/a', bytes: 1_100_000 },
    { route: '/b', bytes: 900_000 },
    { route: '/new', bytes: 500_000 },
  ]
  const baseline = { routes: { '/a': 1_000_000, '/b': 1_000_000 } }
  const drift = totalDrift(rows, baseline, { pct: 1, kb: 512 })
  assert.equal(drift.counted, 2)
  assert.equal(drift.unrecorded, 1)
  assert.equal(drift.recorded, 2_000_000)
  // Measured is the tree, so the route the baseline does not record is in it: the tree did get
  // heavier by the route that was added, and the total is where that shows up.
  assert.equal(drift.measured, 2_500_000)
  assert.equal(drift.growth, 500_000)
  assert.ok(Math.abs(drift.ratio - 0.25) < 1e-9)
  // 500 KB of a 2 MB recorded total is past the percent leg and under the 512 KB leg.
  assert.equal(drift.over, false)
})

test('a total is over only past both of its legs, like a route', () => {
  const baseline = { routes: { '/a': 1_000_000 } }
  // 5% over but 50 KB: the percent leg is exceeded and the KB leg is not.
  assert.equal(
    totalDrift([{ route: '/a', bytes: 1_050_000 }], baseline, { pct: 1, kb: 512 }).over,
    false,
  )
  // 600 KB over on the same route: both legs, and the ratio is reported as the drift.
  const big = totalDrift([{ route: '/a', bytes: 1_600_000 }], baseline, { pct: 1, kb: 512 })
  assert.equal(big.over, true)
  assert.ok(Math.abs(big.ratio - 0.6) < 1e-9)
})

test('an accepted route counts at its accepted bytes, not as drift', () => {
  const rows = [{ route: '/chunks', bytes: 2_000_000 }]
  const baseline = { routes: {}, accepted: { '/chunks': { bytes: 2_000_000 } } }
  assert.equal(totalDrift(rows, baseline).growth, 0)
})

test('pressureOf is 0 at or under the recorded total and 1 at the total tolerance', () => {
  assert.equal(pressureOf(null), 0)
  assert.equal(pressureOf({ recorded: 100, ratio: -0.1, pct: 1 }), 0)
  assert.equal(pressureOf({ recorded: 100, ratio: 0.005, pct: 1 }), 0.5)
  assert.equal(pressureOf({ recorded: 100, ratio: 0.02, pct: 1 }), 1)
})

test('while the total is over, the per-route allowance shrinks toward zero', () => {
  const recorded = 1_000_000
  const baseline = { routes: { '/a': recorded } }
  const rows = [{ route: '/a', bytes: recorded + 11 * 1024 }]
  // Flat tolerance: 11 KB is past the 8 KB leg and under 2% of 1 MB, so the route passes.
  assert.deepEqual(regressions(rows, baseline, { pct: 2, kb: 8 }), [])
  // Half way to the total tolerance: the 8 KB leg is now 4 KB, so the same growth fails.
  const half = {
    measured: 2_010_000,
    recorded: 2_000_000,
    growth: 10_000,
    ratio: 0.005,
    over: false,
    counted: 2,
    unrecorded: 0,
    pct: 1,
    kb: 512,
  }
  const [finding] = regressions(rows, baseline, { pct: 2, kb: 8, total: half })
  assert.equal(finding.kind, 'grew')
  assert.deepEqual(finding.allowance, { pct: 1, kb: 4 })
})

test('a total over its tolerance leads the failures, before the routes that make it up', () => {
  const baseline = { routes: { '/a': 1_000_000, '/b': 1_000_000 } }
  const rows = [
    { route: '/a', bytes: 1_200_000 },
    { route: '/b', bytes: 1_000_000 },
  ]
  const drift = totalDrift(rows, baseline, { pct: 1, kb: 0 })
  assert.equal(drift.over, true)
  const failures = regressions(rows, baseline, { pct: 2, kb: 8, total: drift })
  assert.equal(failures[0].kind, 'total-drift')
  assert.equal(failures[0].growth, 200_000)
  assert.equal(failures[0].counted, 2)
  // /a also fails on its own row: 200 KB is past both legs of a 1 MB route.
  assert.deepEqual(
    failures.slice(1).map((failure) => [failure.kind, failure.route]),
    [['grew', '/a']],
  )
})

test('a pinned total is the recorded side, and a per-route re-baseline keeps it', () => {
  const rows = [{ route: '/a', bytes: 1_200_000 }]
  const baseline = { routes: { '/a': 1_000_000 }, total: { bytes: 900_000, routes: 1 } }
  const drift = totalDrift(rows, baseline, { pct: 1, kb: 0 })
  assert.equal(drift.pinned, true)
  assert.equal(drift.recorded, 900_000)
  assert.equal(drift.growth, 300_000)
  assert.equal(drift.over, true)
})

test('--write-total pins the tree total, and --write-baseline keeps it', () => {
  const { root, weights } = fixtureApp()
  try {
    writeWeights(weights, 1)
    assert.equal(runGate(root, '--write-baseline').status, 0)
    const pinned = runGate(root, '--write-total')
    assert.equal(pinned.status, 0, pinned.stderr)
    assert.match(pinned.stdout, /pinned the tree total/)
    const baselinePath = join(root, 'scripts', 'route-bytes-baseline.json')
    const after = JSON.parse(readFileSync(baselinePath, 'utf8'))
    assert.equal(after.total.routes, 2)
    assert.ok(after.total.bytes > 0)

    // A per-route re-baseline rewrites the rows and keeps the pinned total: that is what makes the
    // total the one number a re-cut cannot reset.
    assert.equal(runGate(root, '--write-baseline').status, 0)
    const again = JSON.parse(readFileSync(baselinePath, 'utf8'))
    assert.deepEqual(again.total, after.total)
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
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

/**
 * The same gate with one tolerance moved. A 2-route fixture can only drift by a few KB, and the
 * total's default 512 KB leg exists so a rounding-level band is not a finding on the real tree, so
 * the cases about the total move its legs themselves instead of pretending the fixture is a repo.
 */
function runGateWith(root, env, ...args) {
  return spawnSync(process.execPath, [GATE, ...args], {
    cwd: root,
    encoding: 'utf8',
    env: { ...process.env, ROUTE_BYTES_ROOT: root, ...env },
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
    assert.match(red.stdout, /1 route\(s\) over their own budget of 2/)

    // The total is a second assertion on the same run. The fixture is 47 KB over on 1 KB recorded,
    // which the total's 512 KB leg hides on purpose, so its legs are moved to see it named.
    const total = runGateWith(
      root,
      { ROUTE_BYTES_TOTAL_KB: '0', ROUTE_BYTES_TOTAL_PCT: '0' },
      '--strict',
    )
    assert.equal(total.status, 1, total.stdout)
    assert.match(total.stdout, /FAIL every route the 2 route\(s\) the baseline records measure/)
    assert.match(total.stdout, /total drift: 47 KB over the 1 KB recorded for the same routes/)

    // The fixture restored: same command, same baseline, nothing over budget. The fixture is a temp
    // directory rather than a git checkout, so the shrink guard has no base branch to compare and the
    // run reports not-run (exit 3) instead of a bare 0 - which is the point of #5161 hole 2: a green
    // line for a run where part of the check was absent is what used to happen.
    writeWeights(weights, 1)
    const green = runGate(root, '--strict')
    assert.equal(green.status, 3, `expected not-run without a base branch\n${green.stdout}`)
    assert.match(green.stdout, /NOT-RUN baseline-shrink: no base branch/)
    assert.match(green.stdout, /ok: no route grew past its recorded bytes/)
    assert.doesNotMatch(green.stdout, /FAIL /)
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})

test('a recorded row above the measurement beyond the band is slack, and one inside it is not', () => {
  // The growth rule only bites where the recorded number is below the tree, so a row above the tree
  // is allowance a regression spends without this check noticing (#5213, audit rank 3).
  const rows = [
    { route: '/cushion', bytes: 1_000_000 },
    { route: '/rounding', bytes: 1_000_000 },
    { route: '/unrecorded', bytes: 1_000_000 },
  ]
  const baseline = { routes: { '/cushion': 1_800_000, '/rounding': 1_001_500 } }
  const failures = baselineSlack(rows, baseline)
  assert.equal(failures.length, 1, JSON.stringify(failures))
  assert.equal(failures[0].kind, 'baseline-slack')
  assert.equal(failures[0].route, '/cushion')
  assert.equal(failures[0].slack, 800_000)
})

test('an accepted route is not slack: its ceiling is a stated debt with its own removal rule', () => {
  const rows = [{ route: '/debt', bytes: 1_000_000 }]
  const baseline = {
    routes: { '/debt': 2_000_000 },
    accepted: { '/debt': { bytes: 2_000_000, reason: 'temporary' } },
  }
  assert.deepEqual(baselineSlack(rows, baseline), [])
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

test('the gate goes red on a row that records more than the tree measures, and green once the row is lowered', () => {
  const { root, weights } = fixtureApp()
  try {
    writeWeights(weights, 48)
    const recorded = runGate(root, '--write-baseline')
    assert.equal(recorded.status, 0, recorded.stderr)

    // The change under review: the fixture route shrinks. The recorded 48 KB is now allowance.
    writeWeights(weights, 1)
    const red = runGate(root, '--strict')
    assert.equal(red.status, 1, `expected the gate to fail\n${red.stdout}`)
    assert.match(
      red.stdout,
      /FAIL \/heavy records \d+ KB and measures \d+ KB: \d+ KB of that recorded number/,
    )
    assert.match(red.stdout, /1 route\(s\) record more than the tree measures/)
    assert.doesNotMatch(red.stdout, /FAIL \/heavy grew/)

    // Lowering the row is the fix: a recorded number is a ceiling, not a cushion.
    const lowered = runGate(root, '--write-baseline')
    assert.equal(lowered.status, 0, lowered.stderr)
    const green = runGate(root, '--strict')
    assert.equal(green.status, 3, `expected not-run without a base branch\n${green.stdout}`)
    assert.doesNotMatch(green.stdout, /FAIL /)
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})

test('baselineGuards fails a baseline that has no entry for many measured routes, with no git (issue #5161)', () => {
  const rows = Array.from({ length: 30 }, (_, i) => ({ route: `/r${i}`, bytes: 1000 }))
  // Half the routes unbudgeted: over the coverage floor, which is where the old guards were blind.
  const half = Object.fromEntries(rows.slice(0, 15).map((r) => [r.route, 1000]))
  const failures = baselineGuards(rows, { routes: half }, null)
  assert.deepEqual(
    failures.map((f) => [f.kind, f.before, f.after, f.count]),
    [['baseline-unrecorded', 15, 30, 15]],
  )
  // Five unbudgeted routes is the tolerance the shrink guard already uses.
  const five = Object.fromEntries(rows.slice(0, 25).map((r) => [r.route, 1000]))
  assert.deepEqual(baselineGuards(rows, { routes: five }, null), [])
  // An accepted entry is a budget: the route is not counted as unrecorded.
  const accepted = {
    '/r25': { bytes: 1000 },
    '/r26': { bytes: 1000 },
    '/r27': { bytes: 1000 },
    '/r28': { bytes: 1000 },
    '/r29': { bytes: 1000 },
  }
  assert.deepEqual(baselineGuards(rows, { routes: five, accepted }, null), [])
  // One wipe, one failure: the coverage guard speaks first and the unrecorded guard stays quiet.
  assert.deepEqual(
    baselineGuards(rows, { routes: {} }, null).map((f) => f.kind),
    ['baseline-empty'],
  )
})

test('paidDownEntries names accepted routes that are back under their pre-#3544 bytes', () => {
  const rows = [
    { route: '/a', bytes: 100 },
    { route: '/b', bytes: 300 },
    { route: '/c', bytes: 50 },
  ]
  const accepted = { '/a': {}, '/b': {}, '/c': {} }
  const pre = { '/a': 200, '/b': 200, '/c': 40 }
  // /a is under its old cost, /b is over it, /c is over by 10 bytes: only /a is due
  assert.deepEqual(paidDownEntries(accepted, rows, pre), ['/a'])
})

test('paidDownEntries says nothing when the file or the row is missing', () => {
  const rows = [{ route: '/a', bytes: 100 }]
  assert.deepEqual(paidDownEntries({ '/a': {} }, rows, null), [])
  assert.deepEqual(paidDownEntries({ '/a': {} }, rows, {}), [])
  // an accepted route the run did not measure is not evidence of a paid-down debt
  assert.deepEqual(paidDownEntries({ '/x': {} }, rows, { '/x': 500 }), [])
})

test('the shrink guard reports not-run when git cannot name a base branch (#5161 hole 2)', () => {
  assert.equal(shrinkGuardNotRun(null), true)
  assert.equal(shrinkGuardNotRun([]), false)
  assert.equal(shrinkGuardNotRun(['/a', '/b']), false)
})

test('a not-run shrink guard exits 3, a failure still exits 1', () => {
  assert.equal(exitCodeFor([], true), 3)
  assert.equal(exitCodeFor([], false), 0)
  assert.equal(exitCodeFor([{ kind: 'grew' }], true), 1)
  assert.equal(exitCodeFor([{ kind: 'grew' }], false), 1)
})

test('the unrecorded tolerance is the number in the baseline, not a constant', () => {
  const rows = [{ route: '/a', bytes: 1000 }]
  // One route with no entry against a recorded tolerance of zero is the finding.
  const strict = baselineGuards(rows, { routes: {}, unrecorded: 0 })
  assert.equal(strict.length, 1)
  assert.equal(strict[0].kind, 'baseline-unrecorded')
  assert.equal(strict[0].count, 1)
  assert.equal(strict[0].allowed, 0)
  // The same tree against a tolerance that records the one route passes, which is what makes the
  // number a ratchet: it moves only when someone writes it down.
  assert.deepEqual(baselineGuards(rows, { routes: {}, unrecorded: 1 }), [])
  // A baseline written before the field existed keeps the old constant rather than failing every
  // route the moment this lands.
  assert.deepEqual(baselineGuards(rows, { routes: {} }), [])
})
