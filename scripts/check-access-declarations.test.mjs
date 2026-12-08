/**
 * A check is worth what its red is. The plant here is a handler that declares `public: false` and
 * calls no gate, written into the directory the checker actually walks - not into /tmp, and not
 * relying on a character the compiler would decode, which are the two ways a plant this week
 * proved nothing.
 */
import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'

import { checkCoverage, checkFile, checkTree, EXEMPT_REASONS } from './check-access-declarations.mjs'

const handler = (access, body = 'export const GET = withRoute(async () => Response.json({}))') =>
  `${body}\n\nexport const access = ${access}\n`

test('a handler that declares public: false and gates nothing is named, not counted', () => {
  const root = mkdtempSync(join(tmpdir(), 'access-decl-'))
  mkdirSync(join(root, 'open'), { recursive: true })
  writeFileSync(
    join(root, 'open', 'route.ts'),
    handler("{ public: false, scope: 'workspace-member' }"),
  )

  const problems = checkTree(root)
  assert.equal(problems.length, 1, problems.join('\n'))
  assert.match(problems[0], /open\/route\.ts declares public: false but no gate call appears/)
})

test('a handler that declares a capability its gate does not name is named', () => {
  const root = mkdtempSync(join(tmpdir(), 'access-decl-'))
  mkdirSync(join(root, 'staff'), { recursive: true })
  writeFileSync(
    join(root, 'staff', 'route.ts'),
    handler(
      "{ visibility: 'workspace' as const, capability: 'courses.staff' }",
      "import { requirePrincipal } from '@/lib/auth'\nexport const GET = withRoute(async (req: Request) => {\n  requirePrincipal(req, { capability: 'content.read' })\n  return Response.json({})\n})",
    ),
  )

  const problems = checkTree(root)
  assert.equal(problems.length, 1, problems.join('\n'))
  assert.match(problems[0], /declares capability 'courses\.staff' but no gate call/)
})

test('a route gated through a helper it imports is judged by the helper, not reported', () => {
  const root = mkdtempSync(join(tmpdir(), 'access-decl-'))
  mkdirSync(join(root, 'staff'), { recursive: true })
  // The shape of the real one: the route calls `classroomStaff`, and the capability is read inside
  // `apps/web/src/server/classroom.ts`, so nothing in the route names it.
  writeFileSync(
    join(root, 'staff-helper.ts'),
    "export async function staffGate(req: Request) {\n  return courseActor(req, 'content.read')\n}\n",
  )
  writeFileSync(
    join(root, 'staff', 'route.ts'),
    handler(
      "{ visibility: 'workspace' as const, capability: 'content.read' }",
      "import { staffGate } from '../staff-helper'\nexport const GET = withRoute(async (req: Request) => {\n  await staffGate(req)\n  return Response.json({})\n})",
    ),
  )

  assert.deepEqual(checkTree(root), [])
})

test('an imported helper that does not name the capability does not excuse the declaration', () => {
  const root = mkdtempSync(join(tmpdir(), 'access-decl-'))
  mkdirSync(join(root, 'staff'), { recursive: true })
  // Not `courseActor`: any courseActor call satisfies any declared capability, because it takes the
  // capability as an argument. The helper names a different capability explicitly, which is the case
  // that must still be reported.
  writeFileSync(
    join(root, 'staff-helper.ts'),
    "export async function staffGate(req: Request) {\n  return requirePrincipal(req, { capability: 'content.edit' })\n}\n",
  )
  writeFileSync(
    join(root, 'staff', 'route.ts'),
    handler(
      "{ visibility: 'workspace' as const, capability: 'courses.staff' }",
      "import { staffGate } from '../staff-helper'\nexport const GET = withRoute(async (req: Request) => {\n  await staffGate(req)\n  return Response.json({})\n})",
    ),
  )

  const problems = checkTree(root)
  assert.equal(problems.length, 1, problems.join('\n'))
  assert.match(problems[0], /declares capability 'courses\.staff' but no gate call/)
})

test('a shim is judged by the handler it re-exports, so a correct target is not reported', () => {
  const root = mkdtempSync(join(tmpdir(), 'access-decl-'))
  mkdirSync(join(root, 'real'), { recursive: true })
  mkdirSync(join(root, 'shim'), { recursive: true })
  writeFileSync(
    join(root, 'real', 'route.ts'),
    handler(
      "{ visibility: 'workspace' as const, capability: 'courses.staff' }",
      "export const DELETE = withRoute(async (req: Request) => {\n  await courseActor(req, 'courses.staff')\n  return Response.json({})\n})",
    ),
  )
  writeFileSync(
    join(root, 'shim', 'route.ts'),
    "export { DELETE } from '../real/route'\n\nexport const access = { visibility: 'workspace' as const, capability: 'courses.staff' }\n",
  )

  assert.deepEqual(checkTree(root), [])
})

test('coverage names a handler with no declaration and no gate it knows', () => {
  const root = mkdtempSync(join(tmpdir(), 'access-cov-'))
  mkdirSync(join(root, 'open'), { recursive: true })
  writeFileSync(join(root, 'open', 'route.ts'), 'export const GET = withRoute(async () => Response.json({}))\n')
  const { problems, exempted } = checkCoverage(root, [])
  assert.equal(exempted, 0)
  assert.equal(problems.length, 1, problems.join('\n'))
  assert.match(problems[0], /open\/route\.ts declares no access and calls no gate/)
})

test('coverage accepts a handler gated through a wrapper the list carries', () => {
  const root = mkdtempSync(join(tmpdir(), 'access-wrap-'))
  mkdirSync(join(root, 'exam'), { recursive: true })
  writeFileSync(
    join(root, 'exam', 'route.ts'),
    'export const GET = withRoute(async (req) => { await examRequest(req); return Response.json({}) })\n',
  )
  const { problems, exempted } = checkCoverage(root, [])
  assert.deepEqual(problems, [])
  assert.equal(exempted, 0)
})

test('coverage accepts an exemption with a reason, and refuses one that is no longer true', () => {
  const root = mkdtempSync(join(tmpdir(), 'access-exempt-'))
  mkdirSync(join(root, 'share'), { recursive: true })
  writeFileSync(join(root, 'share', 'route.ts'), 'export const GET = withRoute(async () => Response.json({}))\n')
  const ok = checkCoverage(root, [{ route: 'share', reason: 'possession-credential' }])
  assert.deepEqual(ok.problems, [])
  assert.equal(ok.exempted, 1)
  // The same exemption on a handler that now gates is a leftover, not a fact: it would be believed.
  writeFileSync(
    join(root, 'share', 'route.ts'),
    'export const GET = withRoute(async (req) => { await requirePrincipal(req); return Response.json({}) })\n',
  )
  const stale = checkCoverage(root, [{ route: 'share', reason: 'possession-credential' }])
  assert.equal(stale.problems.length, 1, stale.problems.join('\n'))
  assert.match(stale.problems[0], /exempts "share", which is not a handler without a gate/)
})

test('coverage refuses a reason outside the closed set', () => {
  const root = mkdtempSync(join(tmpdir(), 'access-reason-'))
  mkdirSync(join(root, 'open'), { recursive: true })
  writeFileSync(join(root, 'open', 'route.ts'), 'export const GET = withRoute(async () => Response.json({}))\n')
  const { problems } = checkCoverage(root, [{ route: 'open', reason: 'because' }])
  assert.equal(problems.length, 1, problems.join('\n'))
  assert.match(problems[0], new RegExp(`not one of ${[...EXEMPT_REASONS].join(', ')}`))
})

test('a content.read declaration is satisfied by courseActor naming the capability at the call', () => {
  const root = mkdtempSync(join(tmpdir(), 'access-caller-'))
  mkdirSync(join(root, 'ext'), { recursive: true })
  const file = join(root, 'ext', 'route.ts')
  writeFileSync(
    file,
    `${handler("{ visibility: 'workspace', capability: 'content.read' }", "export const GET = withRoute(async (req) => { await courseActor(req, 'content.read'); return Response.json({}) })")}`,
  )
  assert.equal(checkFile(file), null)
})
