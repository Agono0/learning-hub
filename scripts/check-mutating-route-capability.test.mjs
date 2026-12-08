/**
 * The verdicts `scripts/check-mutating-route-capability.mjs` gives, on planted modules.
 *
 * Each case is a small tree in memory and the row the scan should reach for it, so a change to the
 * bound, the write tokens or the gate tokens shows up here as a verdict that moved rather than as a
 * number in a report. The trees are read through the same `read`/`has` pair the command uses on the
 * repository, so nothing here spawns a process or depends on the tree being clean.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { analyse, judge, MAX_HOPS } from './check-mutating-route-capability.mjs'

function tree(files) {
  return { read: (path) => (path in files ? files[path] : null), has: (path) => path in files }
}

const policy = { routes: { '/api/things': { POST: ['capability:content.edit'] } } }

/** The route entry plus a handler that names `handlerModule` and runs `body`. */
function planted(handlerModule, body, extra = {}) {
  return tree({
    'apps/web/app/api/things/route.ts': "export { POST } from '@/server/handlers/things/route'\n",
    [handlerModule]: body,
    ...extra,
  })
}

const repo = (fnName) =>
  `export function ${fnName}(body: unknown) {\n  return db.insert(things).values(body).run()\n}\n`

test('a check on the handler and a write in the repo it calls is gated at hop 2', () => {
  const t = planted(
    'apps/web/src/server/handlers/things/route.ts',
    "import { requirePrincipal } from '@/lib/auth'\nimport { createThing } from '@learning-hub/db/repos/things'\nexport const POST = withRoute(async (req: Request) => {\n  requirePrincipal(req, { capability: 'content.edit' })\n  return createThing(req)\n})\n",
    { 'packages/db/src/repos/things.ts': repo('createThing') },
  )
  const [row] = analyse({ policy, ...t })
  assert.equal(row.verdict, 'gated')
  assert.equal(row.hop, 2)
})

test('a callee declared in the same module is a hop too', () => {
  const t = planted(
    'apps/web/src/server/handlers/things/route.ts',
    "import { requirePrincipal } from '@/lib/auth'\nfunction build(body: unknown) {\n  return db.insert(things).values(body).run()\n}\nexport const POST = withRoute(async (req: Request) => {\n  requirePrincipal(req, { capability: 'content.edit' })\n  return build(req)\n})\n",
  )
  const [row] = analyse({ policy, ...t })
  assert.equal(row.verdict, 'gated')
  assert.equal(row.hop, 2)
})

test('a write with no capability check on the path is a finding', () => {
  const t = planted(
    'apps/web/src/server/handlers/things/route.ts',
    "import { createThing } from '@learning-hub/db/repos/things'\nexport const POST = withRoute(async (req: Request) => {\n  return createThing(req)\n})\n",
    { 'packages/db/src/repos/things.ts': repo('createThing') },
  )
  const rows = analyse({ policy, ...t })
  const verdict = judge(rows, { rows: [] })
  assert.equal(rows[0].verdict, 'ungated')
  assert.equal(verdict.findings.length, 1)
  assert.equal(verdict.unresolved.length, 0)
})

test('a `.set(` outside a query chain is not a write, and one inside it is', () => {
  const bare = planted(
    'apps/web/src/server/handlers/things/route.ts',
    "export const POST = withRoute(async (req: Request) => {\n  const cache = new Map()\n  cache.set('k', 1)\n  return Response.json({ ok: true })\n})\n",
  )
  assert.equal(analyse({ policy, ...bare })[0].verdict, 'no-write')

  const chained = planted(
    'apps/web/src/server/handlers/things/route.ts',
    "export const POST = withRoute(async (req: Request) => {\n  db.table(things).set({ title: 'x' }).where(eq(things.id, 1)).run()\n  return Response.json({ ok: true })\n})\n",
  )
  assert.equal(analyse({ policy, ...chained })[0].verdict, 'ungated')
})

test(`a write past hop ${MAX_HOPS} is counted as no-write, and a reason is what carries it`, () => {
  const t = planted(
    'apps/web/src/server/handlers/things/route.ts',
    "import { first } from '@/server/chain'\nexport const POST = withRoute(async (req: Request) => {\n  requirePrincipal(req, { capability: 'content.edit' })\n  return first(req)\n})\n",
    {
      'apps/web/src/server/chain.ts':
        "import { second } from '@/server/chain2'\nexport function first(req: Request) {\n  return second(req)\n}\n",
      'apps/web/src/server/chain2.ts':
        "import { createThing } from '@learning-hub/db/repos/things'\nexport function second(req: Request) {\n  return createThing(req)\n}\n",
      'packages/db/src/repos/things.ts': repo('createThing'),
    },
  )
  const rows = analyse({ policy, ...t })
  assert.equal(rows[0].verdict, 'no-write')
  const bare = judge(rows, { rows: [] })
  assert.equal(bare.findings.length, 0)
  assert.equal(bare.unresolved.length, 1)
  assert.equal(bare.unresolved[0].missingReason, true)
  const carried = judge(
    rows,
    { rows: [] },
    {
      rows: [{ method: 'POST', route: '/api/things', reason: 'planted' }],
    },
  )
  assert.equal(carried.reasoned.length, 1)
  assert.equal(carried.unresolved.length, 0)
})

test('a reason for a route the scan no longer calls no-write is stale', () => {
  const t = planted(
    'apps/web/src/server/handlers/things/route.ts',
    "import { requirePrincipal } from '@/lib/auth'\nexport const POST = withRoute(async (req: Request) => {\n  requirePrincipal(req, { capability: 'content.edit' })\n  return db.insert(things).values(req).run()\n})\n",
  )
  const rows = analyse({ policy, ...t })
  assert.equal(rows[0].verdict, 'gated')
  const verdict = judge(
    rows,
    { rows: [] },
    {
      rows: [{ method: 'POST', route: '/api/things', reason: 'planted' }],
    },
  )
  assert.equal(verdict.staleReasons.length, 1)
  assert.equal(verdict.staleReasons[0].route, '/api/things')
})

test('a write issued as prepared SQL is a write', () => {
  const t = planted(
    'apps/web/src/server/handlers/things/route.ts',
    "import { saveThing } from '@/server/things-store'\nexport const POST = withRoute(async (req: Request) => {\n  requirePrincipal(req, { capability: 'content.edit' })\n  return saveThing(req)\n})\n",
    {
      'apps/web/src/server/things-store.ts':
        'export function saveThing(body: unknown) {\n  const client = getDb().$client\n  return client\n    .prepare(`INSERT INTO things (body) VALUES (?)`)\n    .run(body)\n}\n',
    },
  )
  const rows = analyse({ policy, ...t })
  assert.equal(rows[0].verdict, 'gated')
  assert.equal(rows[0].hop, 2)
})

test('an exception the scan no longer agrees with is reported, and one for a gone row is stale', () => {
  const t = planted(
    'apps/web/src/server/handlers/things/route.ts',
    "import { requirePrincipal } from '@/lib/auth'\nexport const POST = withRoute(async (req: Request) => {\n  requirePrincipal(req, { capability: 'content.edit' })\n  return Response.json({ ok: true })\n})\n",
  )
  const rows = analyse({ policy, ...t })
  assert.equal(rows[0].verdict, 'no-write')
  const verdict = judge(rows, {
    rows: [
      { method: 'POST', route: '/api/things', verdict: 'no-body', reason: 'planted' },
      { method: 'POST', route: '/api/gone', verdict: 'no-write', reason: 'planted' },
    ],
  })
  assert.equal(verdict.unresolved.length, 1)
  assert.equal(verdict.unresolved[0].expected, 'no-body')
  assert.equal(verdict.stale.length, 1)
  assert.equal(verdict.stale[0].route, '/api/gone')
})

test('a handler that re-exports its method is followed to the module that declares it', () => {
  const t = tree({
    'apps/web/app/api/things/route.ts': "export { POST } from '@/server/handlers/things/route'\n",
    'apps/web/src/server/handlers/things/route.ts':
      "export { POST } from '@/server/handlers/things/impl'\n",
    'apps/web/src/server/handlers/things/impl.ts':
      "import { requirePrincipal } from '@/lib/auth'\nexport const POST = withRoute(async (req: Request) => {\n  requirePrincipal(req, { capability: 'content.edit' })\n  return db.insert(things).values({}).run()\n})\n",
  })
  const [row] = analyse({ policy, ...t })
  assert.equal(row.verdict, 'gated')
  assert.equal(row.hop, 1)
})

test('a route whose entry names no handler module is unresolved, not a pass', () => {
  const t = tree({
    'apps/web/app/api/things/route.ts': 'export const POST = async () => new Response(null)\n',
  })
  const [row] = analyse({ policy, ...t })
  assert.equal(row.verdict, 'no-body')
  assert.equal(judge([row], { rows: [] }).unresolved.length, 1)
})

test('a callee a module re-exports from another module is followed to the module that declares it', () => {
  const t = planted(
    'apps/web/src/server/handlers/things/route.ts',
    "import { makeThing } from '@/server/things-index'\nexport const POST = withRoute(async (req: Request) => {\n  requirePrincipal(req, { capability: 'content.edit' })\n  return makeThing(req)\n})\n",
    {
      'apps/web/src/server/things-index.ts':
        "export { makeThing } from '@learning-hub/db/repos/things'\n",
      'packages/db/src/repos/things.ts': repo('makeThing'),
    },
  )
  const rows = analyse({ policy, ...t })
  assert.equal(rows[0].verdict, 'gated')
  assert.equal(rows[0].hop, 2)
})

test('a star re-export is followed too', () => {
  const t = planted(
    'apps/web/src/server/handlers/things/route.ts',
    "import { makeThing } from '@/server/things-index'\nexport const POST = withRoute(async (req: Request) => {\n  requirePrincipal(req, { capability: 'content.edit' })\n  return makeThing(req)\n})\n",
    {
      'apps/web/src/server/things-index.ts': "export * from '@learning-hub/db/repos/things'\n",
      'packages/db/src/repos/things.ts': repo('makeThing'),
    },
  )
  const rows = analyse({ policy, ...t })
  assert.equal(rows[0].verdict, 'gated')
  assert.equal(rows[0].hop, 2)
})
