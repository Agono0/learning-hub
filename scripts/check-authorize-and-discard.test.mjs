// Run: node --test scripts/check-authorize-and-discard.test.mjs
//
// The gate's own proof: a clean tree passes (the control, so a pass here means something), a bare
// gate beside a direct query fails, and a baseline entry naming a file that no longer has a finding
// fails too. Each case runs the real script against a scratch tree through LH_GATE_ROOT, the same way
// scripts/gates-fail-on-findings.test.mjs drives the other gates.
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { test } from 'node:test'

const here = dirname(fileURLToPath(import.meta.url))
const script = join(here, 'check-authorize-and-discard.mjs')

function scratch(t, files) {
  const root = mkdtempSync(join(tmpdir(), 'lh-authz-'))
  t.after(() => rmSync(root, { recursive: true, force: true }))
  mkdirSync(join(root, 'apps/web/src/server/handlers'), { recursive: true })
  mkdirSync(join(root, 'scripts'), { recursive: true })
  for (const [path, text] of Object.entries(files)) {
    const full = join(root, path)
    mkdirSync(dirname(full), { recursive: true })
    writeFileSync(full, text)
  }
  return root
}

function run(root) {
  return spawnSync(process.execPath, [script], {
    encoding: 'utf8',
    env: { ...process.env, LH_GATE_ROOT: root },
  })
}

const BOUND = `import { requirePrincipal } from '@/lib/auth'
export const GET = withRoute(async (req) => {
  const principal = requirePrincipal(req, { capability: 'content.read' })
  const rows = db.select().from(cards).all()
  return Response.json({ rows, who: principal.actorId })
})
`

const BARE = `import { requirePrincipal } from '@/lib/auth'
export const GET = withRoute(async (req) => {
  requirePrincipal(req, { capability: 'content.read' })
  const rows = db.select().from(cards).all()
  return Response.json({ rows })
})
`

test('a handler that binds the principal passes', (t) => {
  const root = scratch(t, { 'apps/web/src/server/handlers/a/route.ts': BOUND })
  const result = run(root)
  assert.equal(result.status, 0, result.stdout + result.stderr)
  assert.match(result.stdout, /0 finding\(s\)/)
})

test('a handler that authorizes and discards the principal fails', (t) => {
  const root = scratch(t, { 'apps/web/src/server/handlers/a/route.ts': BARE })
  const result = run(root)
  assert.equal(result.status, 1, result.stdout + result.stderr)
  assert.match(result.stdout, /a\/route\.ts:\d+ authorizes and discards/)
})

test('a bare gate with no direct query is not a finding', (t) => {
  // The second half of the shape. A guard followed by a repo call is the deliberate pattern this gate
  // leaves to the typechecker, and flagging it would put 406 handlers in the baseline.
  const root = scratch(t, {
    'apps/web/src/server/handlers/a/route.ts': `import { requirePrincipal } from '@/lib/auth'
export const GET = withRoute(async (req) => {
  requirePrincipal(req, { capability: 'content.read' })
  return Response.json({ rows: listCards({ workspaceId: null }) })
})
`,
  })
  const result = run(root)
  assert.equal(result.status, 0, result.stdout + result.stderr)
})

test('a scope helper that resolves the caller clears the file', (t) => {
  // The shape `pages/learning-path` has: a bare gate beside a helper that gates itself, and a read
  // filtered by the workspace that helper returns.
  const root = scratch(t, {
    'apps/web/src/server/handlers/a/route.ts': `import { requirePrincipal } from '@/lib/auth'
import { pageScope } from '../_collab'
export const GET = withRoute(async (req) => {
  requirePrincipal(req, { allowMember: true })
  const workspaceId = pageScope(req, 'content.read')
  const rows = db.select().from(skills).where(inCurriculumWorkspace(skills.workspaceId, workspaceId)).all()
  return Response.json({ rows })
})
`,
  })
  const result = run(root)
  assert.equal(result.status, 0, result.stdout + result.stderr)
  assert.match(result.stdout, /cleared by scope-helper/)
})

test('a scope resolved from the bound principal clears the file', (t) => {
  const root = scratch(t, {
    'apps/web/src/server/handlers/a/route.ts': `import { requirePrincipal } from '@/lib/auth'
export const GET = withRoute(async (req) => {
  const principal = requirePrincipal(req, { capability: 'content.read' })
  requirePrincipal(req, { capability: 'content.read' })
  const rows = db.select().from(cards).where(inCallerWorkspace(cards.workspaceId, writeScope(principal).workspaceId)).all()
  return Response.json({ rows })
})
`,
  })
  const result = run(root)
  assert.equal(result.status, 0, result.stdout + result.stderr)
  assert.match(result.stdout, /cleared by scope-helper/)
})

test('a read of the install singleton clears the file', (t) => {
  const root = scratch(t, {
    'apps/web/src/server/handlers/a/route.ts': `import { requirePrincipal } from '@/lib/auth'
export const GET = withRoute(async (req) => {
  requirePrincipal(req, { capability: 'settings.read' })
  const [row] = db.select().from(userSettings).limit(1).all()
  return Response.json({ row })
})
`,
  })
  const result = run(root)
  assert.equal(result.status, 0, result.stdout + result.stderr)
  assert.match(result.stdout, /cleared by install-singleton/)
})

test('the singleton clearance does not swallow a second table', (t) => {
  // The clearance is about a file whose every query reads that one row. One query on a table with an
  // owner puts it back in the findings, which is what keeps the rule from becoming a hole.
  const root = scratch(t, {
    'apps/web/src/server/handlers/a/route.ts': `import { requirePrincipal } from '@/lib/auth'
export const GET = withRoute(async (req) => {
  requirePrincipal(req, { capability: 'settings.read' })
  const [row] = db.select().from(userSettings).limit(1).all()
  const reports = db.select().from(cardReports).all()
  return Response.json({ row, reports })
})
`,
  })
  const result = run(root)
  assert.equal(result.status, 1, result.stdout + result.stderr)
  assert.match(result.stdout, /authorizes and discards/)
})

test('a baseline entry whose file is fixed fails as stale', (t) => {
  const root = scratch(t, {
    'apps/web/src/server/handlers/a/route.ts': BOUND,
    'scripts/authorize-and-discard-baseline.json': JSON.stringify({
      rule: 'test fixture',
      entries: [{ file: 'apps/web/src/server/handlers/a/route.ts', why: 'planted' }],
    }),
  })
  const result = run(root)
  assert.equal(result.status, 1, result.stdout + result.stderr)
  assert.match(result.stdout, /baseline entry is stale/)
})

test('a finding that is not in the baseline fails', (t) => {
  const root = scratch(t, {
    'apps/web/src/server/handlers/a/route.ts': BARE,
    'scripts/authorize-and-discard-baseline.json': JSON.stringify({ rule: 'test fixture', entries: [] }),
  })
  const result = run(root)
  assert.equal(result.status, 1, result.stdout + result.stderr)
  assert.match(result.stdout, /1 new/)
})

test('a finding the baseline already carries passes', (t) => {
  const root = scratch(t, {
    'apps/web/src/server/handlers/a/route.ts': BARE,
    'scripts/authorize-and-discard-baseline.json': JSON.stringify({
      rule: 'test fixture',
      entries: [{ file: 'apps/web/src/server/handlers/a/route.ts', why: 'planted' }],
    }),
  })
  const result = run(root)
  assert.equal(result.status, 0, result.stdout + result.stderr)
  assert.match(result.stdout, /1 accepted in the baseline/)
})
