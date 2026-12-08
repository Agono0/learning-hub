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
  explainedGaps,
  explainedMap,
  otherExplanations,
  pathNames,
  scanRowScope,
  schemaGaps,
  signatureCanScope,
  verdictFor,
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

/** A baseline with one counted pair and one explained one. */
const split = (
  explainedPairs = ['GET /api/mindmaps/[id]'],
  reason = 'mindmaps has no owner column',
) => ({
  measuredAt: 'abc1234',
  count: 1,
  unscoped: ['GET /api/images/[id]'],
  reasons: { 'GET /api/images/[id]': '#7089' },
  unscopableUntilSchema: {
    count: explainedPairs.length,
    tables: { mindmaps: { reason, pairs: explainedPairs } },
  },
})

const finding = (method, route) => ({ method, route, detail: ['x selects by the id alone'] })

test('a pair the baseline explains as unscopable is printed, never counted', () => {
  // The table has no owner column, so the count must not include it: a number on the board that no
  // route change can move is the thing this section exists to keep out of the count.
  const result = compare(
    [finding('GET', '/api/images/[id]'), finding('GET', '/api/mindmaps/[id]')],
    split(),
  )
  assert.equal(result.count, 1)
  assert.equal(result.explained, 1)
  assert.deepEqual(result.added, [])
  assert.equal(result.verdict, 'level')
})

test('an explained pair that is no longer a finding is stale, and named', () => {
  // The other direction of the same dishonesty: the file claims a schema gap the tree no longer has.
  const result = compare([finding('GET', '/api/images/[id]')], split())
  assert.deepEqual(result.staleExplained, ['GET /api/mindmaps/[id]'])
})

test('an explained pair that is not in the file is still an arrival', () => {
  const result = compare(
    [finding('GET', '/api/images/[id]'), finding('PUT', '/api/nowhere/[id]')],
    split(),
  )
  assert.deepEqual(result.added, ['PUT /api/nowhere/[id]'])
  assert.equal(result.verdict, 'added')
})

test('the explanation is read from the table that carries it', () => {
  const gaps = schemaGaps(split())
  assert.deepEqual([...gaps.keys()], ['GET /api/mindmaps/[id]'])
  assert.equal(gaps.get('GET /api/mindmaps/[id]').table, 'mindmaps')
  assert.match(gaps.get('GET /api/mindmaps/[id]').reason, /no owner column/)
})

test('an explanation with no reason, or a count that does not match, is a finding', () => {
  assert.deepEqual(explainedGaps(split(undefined, '')), ['mindmaps'])
  const miscounted = split()
  miscounted.unscopableUntilSchema.count = 2
  assert.deepEqual(explainedGaps(miscounted), ['count=2 lists=1'])
})

test("a pair explained as not the caller's row is explained, never counted", () => {
  // The row is real and the table may have an owner column, but the route reads no session for it
  // (a share token) or the action is moderation. Counting it would put a fix on the board that
  // would break the feature, so it is explained and the count leaves it out.
  const baseline = split()
  baseline.explainedOtherwise = {
    count: 1,
    pairs: {
      'GET /api/share/[token]': 'the route reads no session; possession of the token is it',
    },
  }
  const result = compare(
    [
      finding('GET', '/api/images/[id]'),
      finding('GET', '/api/mindmaps/[id]'),
      finding('GET', '/api/share/[token]'),
    ],
    baseline,
  )
  assert.equal(result.count, 1)
  assert.equal(result.explained, 2)
  assert.deepEqual(result.added, [])
  assert.deepEqual(result.staleExplained, [])
})

test('the second kind of explanation is read, and an empty one is a finding', () => {
  const baseline = split()
  baseline.explainedOtherwise = { count: 1, pairs: { 'GET /api/share/[token]': '' } }
  assert.deepEqual([...otherExplanations(baseline).keys()], ['GET /api/share/[token]'])
  assert.deepEqual(explainedGaps(baseline), ['GET /api/share/[token]'])
  const both = explainedMap(baseline)
  assert.equal(both.get('GET /api/share/[token]').table, 'not a row-scope gap')
  assert.equal(both.get('GET /api/mindmaps/[id]').table, 'mindmaps')
})

test('a finding outranks a could-not-run, and only an unjudged call is exit 2', () => {
  // The ordering `main()` relies on: every finding and baseline branch returns 1 before the run
  // reaches the unjudged count, so a red is never softened into "I could not look", and a run that
  // judged everything it found exits 0 (#7560, #7998, docs/checks-without-install.md).
  assert.equal(verdictFor({ findings: 1, unjudged: 3 }), 1)
  assert.equal(verdictFor({ unjudged: 3 }), 2)
  assert.equal(verdictFor({ findings: 2 }), 1)
  assert.equal(verdictFor({}), 0)
})
