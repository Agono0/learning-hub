/**
 * The row-scope check's own controls.
 *
 * Each case builds a tree of the two files the check reads - a handler under
 * `apps/web/src/server/handlers` and the repository function it imports - so a case says exactly
 * what it is proving. The first three are the ones that matter: a call whose callee cannot scope is
 * a finding, the same call with a scope is not, and an id that arrives as `Number(id)` is still the
 * id. That last one is the derivation step: the survey found 4 of 24 without it, so a check that
 * lost it would still pass its other cases.
 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import {
  baselineGrowth,
  compare,
  derivedNames,
  pathNames,
  scanRowScope,
  signatureCanScope,
} from './check-row-scope.mjs'

/** Write a fake checkout and return its root. */
function tree(files) {
  const root = mkdtempSync(join(tmpdir(), 'row-scope-'))
  for (const [path, body] of Object.entries(files)) {
    const full = join(root, path)
    mkdirSync(dirname(full), { recursive: true })
    writeFileSync(full, body)
  }
  return root
}

const repo = (signature) =>
  `export function getNote${signature ? '' : ''}(${signature}) {\n  return null\n}\n`

const handler = (
  body,
  { importLine = "import { getNote } from '@learning-hub/db/repos/notes'" } = {},
) => `
${importLine}
import { requirePrincipal } from '@/lib/auth'

export const GET = withRoute(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  requirePrincipal(req, { capability: 'content.read' })
  const { id } = await ctx.params
${body}
})
`

const NOTES_REPO = 'packages/db/src/repos/notes.ts'

test('a call whose callee cannot scope is a finding', () => {
  const root = tree({
    [NOTES_REPO]: repo('id: number, opts: { db?: unknown } = {}'),
    'apps/web/src/server/handlers/notes/[id]/route.ts': handler('  return getNote(Number(id))'),
  })
  const scan = scanRowScope(root)
  assert.equal(scan.findings.length, 1)
  assert.equal(scan.findings[0].route, '/api/notes/[id]')
  assert.equal(scan.findings[0].method, 'GET')
  assert.match(scan.findings[0].detail[0], /getNote/)
})

test('the same call with a scope argument is not a finding', () => {
  const root = tree({
    [NOTES_REPO]: repo('scope: string, id: number'),
    'apps/web/src/server/handlers/notes/[id]/route.ts': handler(
      '  return getNote(writeScope(principal), Number(id))',
    ),
  })
  assert.equal(scanRowScope(root).findings.length, 0)
})

test('an id that arrives as Number(id) is still the id', () => {
  const body = '  const { id } = await ctx.params\n  const noteId = Number.parseInt(id, 10)\n'
  const names = derivedNames(body, pathNames(body))
  assert.ok(names.has('noteId'), 'the derived name has to be in the set the scan follows')
  const root = tree({
    [NOTES_REPO]: repo('id: number'),
    'apps/web/src/server/handlers/notes/[id]/route.ts': handler(`${body}  return getNote(noteId)`),
  })
  assert.equal(scanRowScope(root).findings.length, 1)
})

test('an inline where(eq(<table>.id, id)) is a finding, and a workspace predicate is not', () => {
  const bare = tree({
    [NOTES_REPO]: repo('id: number'),
    'apps/web/src/server/handlers/notes/[id]/route.ts': handler(
      '  return db.select().from(notes).where(eq(notes.id, id)).get()',
    ),
  })
  assert.equal(scanRowScope(bare).findings.length, 1)
  const scoped = tree({
    [NOTES_REPO]: repo('id: number'),
    'apps/web/src/server/handlers/notes/[id]/route.ts': handler(
      '  return db.select().from(notes).where(and(eq(notes.id, id), eq(notes.workspaceId, ws))).get()',
    ),
  })
  assert.equal(scanRowScope(scoped).findings.length, 0)
})

test('a callee that is itself a scope resolver is not the row selector', () => {
  const root = tree({
    [NOTES_REPO]: repo('id: number'),
    'apps/web/src/server/handlers/notes/[id]/route.ts': handler('  return getNoteWorkspace(id)'),
  })
  assert.equal(scanRowScope(root).findings.length, 0)
})

test('a file that names a scope mechanism lands in the reviewed bucket, not the failing one', () => {
  const root = tree({
    [NOTES_REPO]: repo('id: number'),
    'apps/web/src/server/handlers/notes/[id]/route.ts': handler(
      '  const scope = writeScope(principal)\n  return getNote(Number(id))',
    ),
  })
  const scan = scanRowScope(root)
  assert.equal(scan.findings.length, 1)
  assert.equal(scan.findings[0].reviewed, true)
})

test('a call whose signature cannot be found is reported, never counted', () => {
  const root = tree({
    'apps/web/src/server/handlers/notes/[id]/route.ts': handler('  return getNote(Number(id))'),
  })
  const scan = scanRowScope(root)
  assert.equal(scan.findings.length, 0)
  assert.equal(scan.unjudged.length, 1)
})

test('a signature whose only second parameter is the db handle cannot scope', () => {
  assert.equal(signatureCanScope('id: number, opts: { db?: LearningHubDB } = {}'), false)
  assert.equal(signatureCanScope('scope: NoteScope, id: number'), true)
  assert.equal(signatureCanScope('id: number, workspaceId: string'), true)
})

test('the comparison is a set: a swap at the same count is an arrival', () => {
  const current = [
    { route: '/api/a', method: 'GET' },
    { route: '/api/b', method: 'GET' },
  ]
  const baseline = { count: 2, unscoped: ['GET /api/a', 'GET /api/c'] }
  const result = compare(current, baseline)
  assert.equal(result.count, 2)
  assert.equal(result.baselineCount, 2)
  assert.deepEqual(result.added, ['GET /api/b'])
  assert.deepEqual(result.cleared, ['GET /api/c'])
  assert.equal(result.verdict, 'added')
})

test('a baseline may only shrink', () => {
  const baseline = { count: 2, unscoped: ['GET /api/a', 'GET /api/b'] }
  const base = { count: 1, unscoped: ['GET /api/a'] }
  assert.deepEqual(baselineGrowth(baseline, base).grew, ['GET /api/b'])
  assert.deepEqual(baselineGrowth({ count: 1, unscoped: ['GET /api/a'] }, base).grew, [])
})
