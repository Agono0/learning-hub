import assert from 'node:assert/strict'
import { test } from 'node:test'

import {
  apiLiterals,
  classifyRoute,
  evaluate,
  navItems,
  stripComments,
} from './check-seat-surface.mjs'

test('a comment that mentions allowMember is not an opt-in', () => {
  // /api/review says "Not `requireLearner`: that helper admits member sessions (`allowMember: true`)"
  const src = [
    'export const GET = withRoute(async (req) => {',
    '  // Not `requireLearner`: that helper admits member sessions (`allowMember: true`), and this',
    '  requirePrincipal(req, { capability: "content.read" })',
    '})',
  ].join('\n')
  assert.equal(classifyRoute(src), 'owner')
  assert.ok(!stripComments(src).includes('allowMember'))
})

test('one opting-in method makes the route partial, not member-serving', () => {
  const src = [
    'export const GET = withRoute(async (req) => requirePrincipal(req, { capability: "content.read" }))',
    'export const DELETE = withRoute(async (req) =>',
    '  requirePrincipal(req, { allowMember: true, capability: "content.delete" }))',
  ].join('\n')
  assert.equal(classifyRoute(src), 'partial')
})

test('every method opting in is member-serving', () => {
  const src = [
    'export const GET = withRoute(async (req) => requirePrincipal(req, { allowMember: true }))',
    'export const PUT = withRoute(async (req) => requireLearner(req))',
  ].join('\n')
  assert.equal(classifyRoute(src), 'member')
})

test('no guard at all is owner-only, because the default in auth.ts is', () => {
  assert.equal(
    classifyRoute('export const GET = withRoute(async () => new Response("ok"))'),
    'owner',
  )
})

test('navItems reads href, ownerOnly and capability from the item block', () => {
  const src = [
    'export const NAV: NavGroup[] = [',
    '  { group: "Learn", items: [',
    '    { href: "/review", label: "Review", icon: Repeat2, primary: true },',
    '    { href: "/settings/admin", label: "Admin", icon: ShieldCheck, ownerOnly: true },',
    "    { href: '/leagues', label: 'Leagues', icon: Trophy, capability: 'sharing.invite' },",
    '  ] },',
    ']',
  ].join('\n')
  assert.deepEqual(navItems(src), [
    { href: '/review', ownerOnly: false, capability: null },
    { href: '/settings/admin', ownerOnly: true, capability: null },
    { href: '/leagues', ownerOnly: false, capability: 'sharing.invite' },
  ])
})

test('apiLiterals finds quoted endpoints and ignores prose', () => {
  assert.deepEqual(
    apiLiterals(`fetch('/api/review') // see /api/other\napi('/api/decks?x=1')\n'/api/reading'`),
    ['/api/review', '/api/decks?x=1', '/api/reading'],
  )
})

const routes = { '/api/review': 'owner', '/api/me': 'member' }
const items = [
  { href: '/review', ownerOnly: false, capability: null },
  { href: '/me', ownerOnly: false, capability: null },
]
const endpointsOf = (href) => (href === '/review' ? ['/api/review'] : ['/api/me'])
const base = {
  memberServingRoutes: ['/api/me'],
  routeRows: { '/api/me': { serves: 'handlerChecked', check: 'pageScope' } },
  navMismatches: {},
}

test('a newly converted route fails until it is in the baseline', () => {
  const { failures } = evaluate({
    routes: { ...routes, '/api/cards': 'member' },
    items: items.map((i) => (i.href === '/review' ? { ...i, ownerOnly: true } : i)),
    endpointsOf,
    baseline: base,
  })
  assert.equal(failures.length, 1)
  assert.match(failures[0], /\/api\/cards now serves members/)
  assert.match(failures[0], /two-member/)
})

test('a stale baseline entry fails rather than passing quietly', () => {
  const { failures } = evaluate({
    routes,
    items,
    endpointsOf,
    baseline: { memberServingRoutes: ['/api/me', '/api/chunks'], routeRows: base.routeRows, navMismatches: {} },
  })
  assert.ok(failures.some((f) => /\/api\/chunks is in the baseline/.test(f)))
})

test('a destination whose reads are owner-only fails when it is offered to members', () => {
  const { failures } = evaluate({ routes, items, endpointsOf, baseline: base })
  assert.equal(failures.length, 1)
  assert.match(failures[0], /\/review is offered to members/)
})

test('a listed mismatch passes, and fails again once it is fixed', () => {
  const listed = {
    memberServingRoutes: ['/api/me'],
    routeRows: base.routeRows,
    navMismatches: { '/review': 'known' },
  }
  assert.deepEqual(evaluate({ routes, items, endpointsOf, baseline: listed }).failures, [])
  const fixedRoutes = { ...routes, '/api/review': 'member' }
  const { failures } = evaluate({ routes: fixedRoutes, items, endpointsOf, baseline: listed })
  assert.ok(
    failures.some((f) => /\/review is listed as a known nav mismatch but no longer is one/.test(f)),
  )
})

test('a destination with no page module is reported, not judged', () => {
  const { failures, uncovered } = evaluate({
    routes,
    items: [...items, { href: '/ghost', ownerOnly: false, capability: null }],
    endpointsOf: (href) => (href === '/ghost' ? null : endpointsOf(href)),
    baseline: base,
  })
  assert.equal(uncovered['/ghost'], 'no page module at this href')
  assert.equal(failures.length, 1)
})

const noNav = { items: [], endpointsOf }
const oneMember = { '/api/me': 'member' }

/** A row is what says how the route serves a member; a route without one has not been read. */
test('a member route with no row in routeRows fails', () => {
  const { failures } = evaluate({
    ...noNav,
    routes: oneMember,
    baseline: { memberServingRoutes: ['/api/me'], navMismatches: {} },
  })
  assert.equal(failures.length, 1)
  assert.match(failures[0], /no row in routeRows/)
})

test('a row the writer could not classify fails until someone reads the route', () => {
  const { failures } = evaluate({
    ...noNav,
    routes: oneMember,
    baseline: {
      memberServingRoutes: ['/api/me'],
      routeRows: { '/api/me': { serves: 'unreviewed' } },
      navMismatches: {},
    },
  })
  assert.equal(failures.length, 1)
  assert.match(failures[0], /unreviewed/)
})

test('customRoleOnly without the capability names nothing, so it fails', () => {
  const { failures } = evaluate({
    ...noNav,
    routes: oneMember,
    baseline: {
      memberServingRoutes: ['/api/me'],
      routeRows: { '/api/me': { serves: 'customRoleOnly' } },
      navMismatches: {},
    },
  })
  assert.equal(failures.length, 1)
  assert.match(failures[0], /names no capability/)
})

test('a builtinMember row must carry its case id, or say pending', () => {
  const { failures } = evaluate({
    ...noNav,
    routes: oneMember,
    baseline: {
      memberServingRoutes: ['/api/me'],
      routeRows: { '/api/me': { serves: 'builtinMember', capability: ['content.read'] } },
      navMismatches: {},
    },
  })
  assert.equal(failures.length, 1)
  assert.match(failures[0], /builtinMember with no case/)
})

test('a pending case passes the default run and fails under --strict', () => {
  const baseline = {
    memberServingRoutes: ['/api/me'],
    routeRows: {
      '/api/me': { serves: 'builtinMember', capability: ['content.read'], case: 'pending' },
    },
    navMismatches: {},
  }
  assert.deepEqual(evaluate({ ...noNav, routes: oneMember, baseline }).failures, [])
  const strict = evaluate({ ...noNav, routes: oneMember, baseline, strict: true })
  assert.equal(strict.failures.length, 1)
  assert.match(strict.failures[0], /case is still pending/)
})

test('a row left behind for a route that stopped serving members fails', () => {
  const { failures } = evaluate({
    ...noNav,
    routes: oneMember,
    baseline: {
      memberServingRoutes: ['/api/me'],
      routeRows: { ...base.routeRows, '/api/chunks': { serves: 'builtinMember' } },
      navMismatches: {},
    },
  })
  assert.equal(failures.length, 1)
  assert.match(failures[0], /does not serve members/)
})
