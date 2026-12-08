/**
 * The list-scope check's own controls.
 *
 * Each case builds the two files the check reads - a list route under
 * `apps/web/src/server/handlers` and the repository function it imports - so a case says exactly what
 * it proves. The four that matter are the rule itself: a callee that takes a scope and never puts it
 * in a predicate is a finding, the same callee with the predicate is not, a callee that forwards the
 * scope to one that spends it is not, and a callee that forwards it somewhere this check cannot read
 * is reported as unjudged rather than counted either way.
 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { compare, scanListScope, spendsScope } from './check-list-scope.mjs'

/** Write a fake checkout and return its root. */
function tree(files) {
  const root = mkdtempSync(join(tmpdir(), 'list-scope-'))
  for (const [path, body] of Object.entries(files)) {
    const full = join(root, path)
    mkdirSync(dirname(full), { recursive: true })
    writeFileSync(full, body)
  }
  return root
}

const ROUTE = `import { listThing } from '@learning-hub/db/repos/thing'
export const GET = async () => {
  return Response.json({ rows: listThing('ws-1') })
}
`

const repo = (body) => `export function listThing(workspaceId: string, db: any) {\n${body}\n}\n`

const scanOne = (body) =>
  scanListScope(
    tree({
      'apps/web/src/server/handlers/things/route.ts': ROUTE,
      'packages/db/src/repos/thing.ts': repo(body),
    }),
  )

test('a callee that takes a scope and never spends it is a finding', () => {
  const scan = scanOne('  return db.select().from(rows).all()')
  assert.deepEqual(
    scan.findings.map((hit) => `${hit.route} ${hit.callee}`),
    ['/things listThing'],
  )
  assert.deepEqual(scan.unjudged, [])
})

test('the same callee with the scope in a predicate is not a finding', () => {
  const scan = scanOne(
    '  return db.select().from(rows).where(eq(rows.workspaceId, workspaceId)).all()',
  )
  assert.deepEqual(scan.findings, [])
})

test('a callee that forwards the scope to one that spends it is not a finding', () => {
  // The shape every repository in this tree uses: the outer function hands the workspace to a helper.
  const root = tree({
    'apps/web/src/server/handlers/things/route.ts': ROUTE,
    'packages/db/src/repos/thing.ts': `export function listThing(workspaceId: string, db: any) {
  return inner(db, workspaceId)
}

function inner(db: any, workspaceId: string) {
  return db.select().from(rows).where(eq(rows.workspaceId, workspaceId)).all()
}
`,
  })
  assert.deepEqual(scanListScope(root).findings, [])
})

test('a callee that forwards the scope somewhere it cannot read is unjudged, never counted', () => {
  const root = tree({
    'apps/web/src/server/handlers/things/route.ts': ROUTE,
    // It reads a table itself and hands the scope to something this tree does not declare: the
    // case the check must refuse to guess about in either direction.
    'packages/db/src/repos/thing.ts': `export function listThing(workspaceId: string, db: any) {
  const rows = db.select().from(t).all()
  return notInThisTree(rows, workspaceId)
}
`,
  })
  const scan = scanListScope(root)
  assert.deepEqual(scan.findings, [])
  assert.deepEqual(scan.unjudged, ['/things listThing'])
})

test('a callee that reads no table is not a list selector', () => {
  // A guard that happens to take a scope cannot leak a row, and counting it would be the noise that
  // makes a baseline meaningless.
  const scan = scanOne('  if (!workspaceId) throw new Error("no workspace")')
  assert.deepEqual(scan.findings, [])
  assert.deepEqual(scan.unjudged, [])
})

test('the comparison is a set, and a baseline may only shrink', () => {
  const baseline = {
    count: 1,
    unspent: ['/things listThing'],
    reasons: { '/things listThing': '#7089' },
  }
  const same = compare([{ route: '/things', callee: 'listThing' }], baseline)
  assert.equal(same.count, 1)
  assert.deepEqual(same.added, [])
  assert.equal(same.verdict, 'level')
  const swapped = compare([{ route: '/things', callee: 'otherThing' }], baseline)
  assert.deepEqual(swapped.added, ['/things otherThing'])
  assert.equal(swapped.verdict, 'added')
})

test('a scope spent in raw SQL counts as spent', () => {
  const sources = [['f.ts', '']]
  const result = spendsScope(
    sources,
    'actorId: string',
    '  client.prepare("SELECT * FROM t WHERE actor_id = ?").all(actorId)',
  )
  assert.equal(result.spent, true)
})
