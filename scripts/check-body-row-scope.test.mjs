/**
 * The body-row-scope check's own controls.
 *
 * Each case builds a tree of the two files the check reads - a handler under
 * `apps/web/src/server/handlers` and the repository function it imports - so a case says exactly
 * what it is proving. The ones that matter most are the first, the second and the fourth: a call
 * whose callee cannot scope is a finding, the same call with a scope is not, and an id that arrives
 * as `Number(deckId)` is still the id. The body form is the reason this check exists beside the
 * path one: `check-row-scope.mjs` never reads a request body, so none of these cases is visible to
 * it.
 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import {
  baselineGrowth,
  bodyIdNames,
  compare,
  explainedMap,
  scanBodyRowScope,
  verdictFor,
  writerExplanations,
} from './check-body-row-scope.mjs'

/** Write a fake checkout and return its root. */
function tree(files) {
  const root = mkdtempSync(join(tmpdir(), 'body-row-scope-'))
  for (const [path, body] of Object.entries(files)) {
    const full = join(root, path)
    mkdirSync(dirname(full), { recursive: true })
    writeFileSync(full, body)
  }
  return root
}

const CARD_REPO = 'packages/db/src/repos/cards.ts'
const CARD_ROUTE = 'apps/web/src/server/handlers/cards/route.ts'

const repo = (signature) => `export function getCard(${signature}) {\n  return null\n}\n`

const handler = (
  body,
  { importLine = "import { getCard } from '@learning-hub/db/repos/cards'" } = {},
) => `
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
${importLine}

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.edit' })
  const body = await readJson(req, cardSchema)
${body}
})
`

test('a repository call whose first argument is an id from the body is a finding', () => {
  const root = tree({
    [CARD_REPO]: repo('id: number, opts: { db?: unknown } = {}'),
    [CARD_ROUTE]: handler('  return Response.json(getCard(body.cardId))'),
  })
  const scan = scanBodyRowScope(root)
  assert.equal(scan.findings.length, 1)
  assert.equal(scan.findings[0].route, '/api/cards')
  assert.equal(scan.findings[0].method, 'POST')
  assert.match(scan.findings[0].detail[0], /getCard/)
})

test('the same call with a scope argument is not a finding', () => {
  const root = tree({
    [CARD_REPO]: repo('id: number, opts: { db?: unknown } = {}'),
    [CARD_ROUTE]: handler('  return Response.json(getCard(body.cardId, principal.workspaceId))'),
  })
  assert.equal(scanBodyRowScope(root).findings.length, 0)
})

test('a guard that takes the same id and a scope covers it for the rest of the method', () => {
  const root = tree({
    [CARD_REPO]: repo('id: number, opts: { db?: unknown } = {}'),
    'apps/web/src/server/deck-scope.ts':
      'export function requireDeckInWorkspace(deckId: number, workspaceId: string | null) {\n  return deckId\n}\n',
    [CARD_ROUTE]: handler(
      `  requireDeckInWorkspace(body.cardId, principal.workspaceId)
  return Response.json(getCard(body.cardId))`,
      {
        importLine:
          "import { getCard } from '@learning-hub/db/repos/cards'\nimport { requireDeckInWorkspace } from '@/server/deck-scope'",
      },
    ),
  })
  assert.equal(scanBodyRowScope(root).findings.length, 0)
})

test('an id derived through Number is still the id', () => {
  const root = tree({
    [CARD_REPO]: repo('id: number, opts: { db?: unknown } = {}'),
    [CARD_ROUTE]: handler(
      '  const cardId = Number(body.cardId)\n  return Response.json(getCard(cardId))',
    ),
  })
  const scan = scanBodyRowScope(root)
  assert.equal(scan.findings.length, 1)
})

test('a body key that is not a row id is not a finding', () => {
  const root = tree({
    [CARD_REPO]: repo('id: number, opts: { db?: unknown } = {}'),
    [CARD_ROUTE]: handler('  return Response.json({ title: body.title, ok: true })'),
  })
  assert.equal(scanBodyRowScope(root).findings.length, 0)
})

test('an inline where on the id with no workspace predicate is a finding, and with one is not', () => {
  const bare = tree({
    [CARD_ROUTE]: handler(
      '  return db.select().from(cards).where(eq(cards.id, body.cardId)).get()',
    ),
  })
  const scoped = tree({
    [CARD_ROUTE]: handler(
      '  return db.select().from(cards).where(and(eq(cards.id, body.cardId), eq(cards.workspaceId, principal.workspaceId))).get()',
    ),
  })
  assert.equal(scanBodyRowScope(bare).findings.length, 1)
  assert.equal(scanBodyRowScope(scoped).findings.length, 0)
})

test('a destructured id is read as an id, and a non-id key beside it is not', () => {
  const names = bodyIdNames('const { deckId, title } = body\nconst cardId = Number(deckId)')
  assert.ok(names.has('deckId'))
  assert.ok(!names.has('title'))
})

test('a writer gap explains its pair, and a stale explanation is reported', () => {
  const baseline = {
    count: 0,
    unscoped: [],
    reasons: {},
    writerGaps: { count: 1, pairs: { 'POST /api/cards': 'the writer pins the column to null' } },
  }
  assert.equal(writerExplanations(baseline).size, 1)
  assert.equal(explainedMap(baseline).has('POST /api/cards'), true)
  const live = compare([{ method: 'POST', route: '/api/cards', detail: [] }], baseline)
  assert.equal(live.count, 0)
  assert.deepEqual(live.staleExplained, [])
  const gone = compare([], baseline)
  assert.deepEqual(gone.staleExplained, ['POST /api/cards'])
})

test('a baseline may only shrink', () => {
  const base = { count: 1, unscoped: ['POST /api/cards'] }
  const grew = { count: 2, unscoped: ['POST /api/cards', 'POST /api/decks'] }
  assert.deepEqual(baselineGrowth(grew, base).grew, ['POST /api/decks'])
  assert.deepEqual(baselineGrowth(base, base).grew, [])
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
