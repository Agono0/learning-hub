import assert from 'node:assert/strict'
import { test } from 'node:test'
import { ACCEPTED_CAP, firstLoadBytes, regressions, routePathOf } from './check-route-bytes.mjs'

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
    regressions(rows, baseline, { pct: 2, kb: 8 }).map((failure) => failure.route),
    ['/accepted-grown'],
  )
})

test('the accepted map is capped at two, and the cap bites with or without a stated reason', () => {
  assert.equal(ACCEPTED_CAP, 2)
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
  // Two entries sit at the cap -> not a failure.
  assert.deepEqual(regressions(rows, twoAccepted, { pct: 2, kb: 8 }), [])
  // A third entry is a re-baseline with extra steps -> a failure.
  assert.deepEqual(
    regressions(rows, threeAccepted, { pct: 2, kb: 8 }).map((failure) => failure.kind),
    ['accepted-cap-exceeded'],
  )
  // A stated reason records why the cap sits where it does; it does not lift it. A cap that reports
  // a pass while it is exceeded is not a cap.
  assert.deepEqual(
    regressions(
      rows,
      { ...threeAccepted, acceptedCapReason: 'two routes share one cause and land in different PRs' },
      { pct: 2, kb: 8 },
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
  const [failure] = regressions(rows, baseline, { pct: 2, kb: 8 })
  assert.equal(failure.kind, 'accepted-route-grew')
  assert.equal(failure.removal, 'the i18n split')
})
