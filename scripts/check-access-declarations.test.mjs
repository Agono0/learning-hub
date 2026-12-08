/**
 * A check is worth what its red is. The plant here is a handler that declares `public: false` and
 * calls no gate, written into the directory the checker actually walks - not into /tmp, and not
 * relying on a character the compiler would decode, which are the two ways a plant this week
 * proved nothing.
 *
 * The second red worth proving is the one #6667 is about: a handler that declares nothing at all.
 * Its failure has to carry the declaration to add, because the fix is a paste and not a decision.
 */
import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'

import {
  carriedByRegistry,
  checkCoverage,
  checkFile,
  checkTree,
  declarationSlot,
  EXEMPT_REASONS,
  isPublicPath,
  renderDeclaration,
  routeOf,
  withDeclaration,
  writeDeclarations,
} from './check-access-declarations.mjs'

const handler = (access, body = 'export const GET = withRoute(async () => Response.json({}))') =>
  `${body}\n\nconst access = ${access}\n`

test('a handler that declares public: false and gates nothing is named, not counted', () => {
  const root = mkdtempSync(join(tmpdir(), 'access-decl-'))
  mkdirSync(join(root, 'open'), { recursive: true })
  writeFileSync(
    join(root, 'open', 'route.ts'),
    handler("{ public: false, scope: 'workspace-member' }"),
  )

  const problems = checkTree(root)
  assert.equal(problems.length, 1, problems.join('\n'))
  assert.match(problems[0], /open\/route\.ts declares access but calls no gate this check knows/)
})

test('a handler that declares a capability its gate does not name is named', () => {
  const root = mkdtempSync(join(tmpdir(), 'access-decl-'))
  mkdirSync(join(root, 'staff'), { recursive: true })
  writeFileSync(
    join(root, 'staff', 'route.ts'),
    handler(
      "{ public: false, scope: 'actor', capability: 'courses.staff' }",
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
      "{ public: false, scope: 'actor', capability: 'content.read' }",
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
      "{ public: false, scope: 'actor', capability: 'courses.staff' }",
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
      "{ public: false, scope: 'actor', capability: 'courses.staff' }",
      "export const DELETE = withRoute(async (req: Request) => {\n  await courseActor(req, 'courses.staff')\n  return Response.json({})\n})",
    ),
  )
  writeFileSync(
    join(root, 'shim', 'route.ts'),
    "export { DELETE } from '../real/route'\n\nconst access = { public: false, scope: 'actor', capability: 'courses.staff' } as const\n",
  )

  assert.deepEqual(checkTree(root), [])
})

test('a handler that declares nothing is named, and the failure carries the declaration to add', () => {
  const root = mkdtempSync(join(tmpdir(), 'access-cov-'))
  mkdirSync(join(root, 'pages'), { recursive: true })
  writeFileSync(
    join(root, 'pages', 'route.ts'),
    "export const GET = withRoute(async (req: Request) => {\n  requirePrincipal(req, { capability: 'content.read' })\n  return Response.json({})\n})\n",
  )
  const { problems } = checkCoverage(root, [])
  assert.equal(problems.length, 1, problems.join('\n'))
  assert.match(
    problems[0],
    /declares no access: add `const access = \{ public: false, scope: 'actor', capability: 'content\.read' \} as const`/,
  )
})

test('coverage names a handler with no declaration and no gate it knows', () => {
  const root = mkdtempSync(join(tmpdir(), 'access-cov-'))
  mkdirSync(join(root, 'open'), { recursive: true })
  writeFileSync(
    join(root, 'open', 'route.ts'),
    'export const GET = withRoute(async () => Response.json({}))\n',
  )
  const { problems, exempted } = checkCoverage(root, [])
  assert.equal(exempted, 0)
  assert.equal(problems.length, 1, problems.join('\n'))
  assert.match(problems[0], /open\/route\.ts declares no access and calls no gate/)
})

test('a scope the gate does not prove is named', () => {
  const root = mkdtempSync(join(tmpdir(), 'access-scope-'))
  mkdirSync(join(root, 'own'), { recursive: true })
  writeFileSync(
    join(root, 'own', 'route.ts'),
    handler(
      "{ public: false, scope: 'workspace-member', capability: 'content.read' }",
      "export const GET = withRoute(async (req: Request) => {\n  requirePrincipal(req, { capability: 'content.read' })\n  return Response.json({})\n})",
    ),
  )
  const problems = checkTree(root)
  assert.equal(problems.length, 1, problems.join('\n'))
  assert.match(problems[0], /declares scope 'workspace-member' but its gate proves 'actor'/)
})

test('a declaration that leaves out a capability its gate asks for is named', () => {
  const root = mkdtempSync(join(tmpdir(), 'access-caps-'))
  mkdirSync(join(root, 'both'), { recursive: true })
  writeFileSync(
    join(root, 'both', 'route.ts'),
    handler(
      "{ public: false, scope: 'actor', capability: 'content.read' }",
      "export const GET = withRoute(async (req: Request) => {\n  requirePrincipal(req, { capability: 'content.read' })\n  return Response.json({})\n})\nexport const POST = withRoute(async (req: Request) => {\n  requirePrincipal(req, { capability: 'content.edit' })\n  return Response.json({})\n})",
    ),
  )
  const problems = checkTree(root)
  assert.equal(problems.length, 1, problems.join('\n'))
  assert.match(problems[0], /leaves out 'content\.edit', which its gate asks for/)
})

test('a module imported for a helper the route never calls is not a gate', () => {
  const root = mkdtempSync(join(tmpdir(), 'access-hop-'))
  mkdirSync(join(root, 'public'), { recursive: true })
  // The real shape: a public form route imports `notFound` from the forms guard, and the guard also
  // exports `formInScope`, which requires a principal. Reading the module instead of the helper made
  // every public form route look gated by a member helper it never calls.
  writeFileSync(
    join(root, 'guard.ts'),
    "export function formInScope(req: Request) {\n  return requirePrincipal(req, { capability: 'content.read' })\n}\nexport function notFound() {\n  return Response.json({ error: 'Not found' }, { status: 404 })\n}\n",
  )
  writeFileSync(
    join(root, 'public', 'route.ts'),
    handler(
      "{ public: true, scope: 'public' }",
      "import { notFound } from '../guard'\nexport const GET = withRoute(async () => notFound())",
    ),
  )
  assert.deepEqual(checkTree(root, [{ route: 'public', reason: 'public-by-design' }]), [])
})

test('coverage accepts an exemption with a reason, and refuses one that is no longer true', () => {
  const root = mkdtempSync(join(tmpdir(), 'access-exempt-'))
  mkdirSync(join(root, 'share'), { recursive: true })
  writeFileSync(
    join(root, 'share', 'route.ts'),
    handler(
      "{ public: true, scope: 'possession' }",
      'export const GET = withRoute(async () => Response.json({}))',
    ),
  )
  const ok = checkCoverage(root, [{ route: 'share', reason: 'possession-credential' }])
  assert.deepEqual(ok.problems, [])
  assert.equal(ok.exempted, 1)
  // The same exemption on a handler that now gates is a leftover, not a fact: it would be believed.
  writeFileSync(
    join(root, 'share', 'route.ts'),
    handler(
      "{ public: false, scope: 'actor' }",
      'export const GET = withRoute(async (req) => { await requirePrincipal(req); return Response.json({}) })',
    ),
  )
  const stale = checkCoverage(root, [{ route: 'share', reason: 'possession-credential' }])
  assert.ok(
    stale.problems.some((p) =>
      /exempts "share", but that handler calls a gate that resolves a caller/.test(p),
    ),
    stale.problems.join('\n'),
  )
})

test('coverage refuses a reason outside the closed set', () => {
  const root = mkdtempSync(join(tmpdir(), 'access-reason-'))
  mkdirSync(join(root, 'open'), { recursive: true })
  writeFileSync(
    join(root, 'open', 'route.ts'),
    handler(
      "{ public: true, scope: 'public' }",
      'export const GET = withRoute(async () => Response.json({}))',
    ),
  )
  const { problems } = checkCoverage(root, [{ route: 'open', reason: 'because' }])
  assert.equal(problems.length, 1, problems.join('\n'))
  assert.match(problems[0], new RegExp(`not one of ${[...EXEMPT_REASONS].join(', ')}`))
})

test('the declaration a failure asks for is the one the writer would write', () => {
  const root = mkdtempSync(join(tmpdir(), 'access-write-'))
  mkdirSync(join(root, 'pages'), { recursive: true })
  const gated = join(root, 'pages', 'route.ts')
  writeFileSync(
    gated,
    "import { requirePrincipal } from '@/lib/auth'\n\nexport const GET = withRoute(async (req: Request) => {\n  requirePrincipal(req, { capability: 'content.read' })\n  return Response.json({})\n})\n",
  )
  mkdirSync(join(root, 'open'), { recursive: true })
  writeFileSync(
    join(root, 'open', 'route.ts'),
    'export const GET = withRoute(async () => Response.json({}))\n',
  )

  const { written, ungated } = writeDeclarations(root, [])
  assert.deepEqual(written, ['pages'])
  assert.deepEqual(ungated, ['open'])
  assert.match(
    readFileSync(gated, 'utf8'),
    /const access = \{ public: false, scope: 'actor', capability: 'content\.read' \} as const/,
  )
  // The ungated handler is still named: a declaration written for it would be a claim nobody proved.
  const left = checkTree(root)
  assert.equal(left.length, 1, left.join('\n'))
  assert.match(left[0], /open\/route\.ts declares no access and calls no gate/)
})

test('a declaration goes above the doc comment of the statement it precedes', () => {
  const root = mkdtempSync(join(tmpdir(), 'access-slot-'))
  mkdirSync(join(root, 'pages'), { recursive: true })
  const file = join(root, 'pages', 'route.ts')
  writeFileSync(
    file,
    "import { requirePrincipal } from '@/lib/auth'\n\n/** GET /api/pages. */\nexport const GET = withRoute(async (req: Request) => {\n  requirePrincipal(req, { capability: 'content.read' })\n  return Response.json({})\n})\n",
  )
  const { text } = withDeclaration(file)
  assert.match(text ?? '', /\} as const\n\n\/\*\* GET \/api\/pages\. \*\/\nexport const GET/)
})

test('the rendered declaration is what prettier prints, at any capability count', () => {
  assert.equal(
    renderDeclaration({ public: true, scope: 'public', capabilities: [] }),
    "const access = { public: true, scope: 'public' } as const",
  )
  // 84 columns: prettier keeps it on one line, so the writer has to as well.
  assert.equal(
    renderDeclaration({ public: false, scope: 'actor', capabilities: ['content.read'] }),
    "const access = { public: false, scope: 'actor', capability: 'content.read' } as const",
  )
  // 95 columns is still inside the width; a longer scope and capability are not.
  assert.equal(
    renderDeclaration({ public: false, scope: 'workspace-member', capabilities: ['content.read'] }),
    "const access = { public: false, scope: 'workspace-member', capability: 'content.read' } as const",
  )
  assert.equal(
    renderDeclaration({
      public: false,
      scope: 'workspace-member',
      capabilities: ['curriculum.authorization'],
    }),
    "const access = {\n  public: false,\n  scope: 'workspace-member',\n  capability: 'curriculum.authorization',\n} as const",
  )
  // Four ids still fit inside the property line; six do not, and the array breaks element by element.
  const four = renderDeclaration({
    public: false,
    scope: 'workspace-member',
    capabilities: ['content.read', 'content.edit', 'content.delete', 'sharing.invite'],
  })
  assert.match(
    four,
    / {2}capabilities: \['content\.read', 'content\.edit', 'content\.delete', 'sharing\.invite'\],/,
  )
  const six = renderDeclaration({
    public: false,
    scope: 'workspace-member',
    capabilities: [
      'content.read',
      'content.edit',
      'content.delete',
      'sharing.invite',
      'settings.workspace',
      'members.invite',
    ],
  })
  for (const line of six.split('\n')) assert.ok(line.length <= 100, line)
  assert.match(six, /capabilities: \[\n {4}'content\.read',/)
})

test('a declaration above a handler that calls no gate is not believed either', () => {
  const root = mkdtempSync(join(tmpdir(), 'access-belief-'))
  mkdirSync(join(root, 'open'), { recursive: true })
  writeFileSync(
    join(root, 'open', 'route.ts'),
    handler(
      "{ public: true, scope: 'public' }",
      'export const GET = withRoute(async () => Response.json({}))',
    ),
  )
  const problems = checkTree(root)
  assert.equal(problems.length, 1, problems.join('\n'))
  assert.match(problems[0], /declares access but calls no gate this check knows/)
})

test('declarationSlot leaves a file with no imports at the top', () => {
  const src = 'export const GET = withRoute(async () => Response.json({}))\n'
  assert.equal(declarationSlot(src), 0)
})

test('a declaration that is exported and nothing carries is the finding', () => {
  const root = mkdtempSync(join(tmpdir(), 'access-export-'))
  mkdirSync(join(root, 'pages'), { recursive: true })
  writeFileSync(
    join(root, 'pages', 'route.ts'),
    "export const GET = withRoute(async (req: Request) => {\n  requirePrincipal(req, { capability: 'content.read' })\n  return Response.json({})\n})\n\nexport const access = { public: false, scope: 'actor', capability: 'content.read' } as const\n",
  )
  const problems = checkTree(root)
  assert.equal(problems.length, 1, problems.join('\n'))
  assert.match(problems[0], /exports its access declaration, and nothing carries it/)
})

test('a declaration the registry carries is not a finding, and an export it does not carry still is', () => {
  const registrySrc = [
    "import * as pages from '../server/handlers/pages/route'",
    "add('pages', pages)",
  ].join('\n')
  assert.equal(carriedByRegistry('apps/web/src/server/handlers/pages/route.ts', registrySrc), true)
  // A read off the namespace is the same consumption, without going through the registrar.
  assert.equal(
    carriedByRegistry(
      'apps/web/src/server/handlers/pages/route.ts',
      "import * as pages from '../server/handlers/pages/route'\nconst a = pages.access",
    ),
    true,
  )
  // An import the registry never hands to the registrar is not a consumption.
  assert.equal(
    carriedByRegistry(
      'apps/web/src/server/handlers/pages/route.ts',
      "import * as pages from '../server/handlers/pages/route'",
    ),
    false,
  )
  // A module the route table does not import is the case the rule was written for.
  assert.equal(
    carriedByRegistry('apps/web/src/server/handlers/orphan/route.ts', registrySrc),
    false,
  )
  // A file outside the handler tree has no route to carry it.
  assert.equal(carriedByRegistry('scripts/thing.ts', registrySrc), false)
})

test('a resolver is not a gate: a possession route that calls one is public, not gated', () => {
  const root = mkdtempSync(join(tmpdir(), 'access-resolver-'))
  mkdirSync(join(root, 'pages', '[token]'), { recursive: true })
  const file = join(root, 'pages', '[token]', 'route.ts')
  const exemptions = [{ route: 'pages/[token]', reason: 'possession-credential' }]
  const resolver = [
    "import { resolvePrincipal } from '@/lib/auth'",
    'export const GET = withRoute(async (req) => {',
    '  const outcome = resolvePrincipal(req)',
    '  return Response.json({ ok: outcome.ok })',
    '})',
  ].join('\n')

  writeFileSync(file, handler("{ public: true, scope: 'possession' }", resolver))
  assert.deepEqual(checkTree(root, exemptions), [])

  // The shape the resolver produced before this rule: a published page recorded as one a member has
  // to reach. It is wrong in the direction that matters, because the route answers before anyone has
  // a session.
  writeFileSync(file, handler("{ public: false, scope: 'actor' }", resolver))
  const problems = checkTree(root, exemptions)
  assert.equal(problems.length, 1, problems.join('\n'))
  assert.match(problems[0], /declares public: false but calls no gate/)
})

test('a capability passed as a constant is declared as the id it names', () => {
  const root = mkdtempSync(join(tmpdir(), 'access-constant-'))
  mkdirSync(join(root, 'habits'), { recursive: true })
  const file = join(root, 'habits', 'route.ts')
  const gate = (capability) =>
    `export const GET = withRoute(async (req) => {\n  const p = requirePrincipal(req, { capability: ${capability} })\n  return Response.json({ ok: p.actorId })\n})`

  writeFileSync(
    file,
    handler(
      "{ public: false, scope: 'actor', capability: 'habits.read' }",
      gate('ROUTE_CAPABILITIES.habitsRead'),
    ),
  )
  assert.deepEqual(checkTree(root), [])

  // A route that asks for one capability and records another is the failure the constants were
  // hidden behind: the gate was there, the declaration named nothing, and nothing could tell.
  writeFileSync(
    file,
    handler(
      "{ public: false, scope: 'actor', capability: 'habits.write' }",
      gate('ROUTE_CAPABILITIES.habitsRead'),
    ),
  )
  const problems = checkTree(root)
  assert.equal(problems.length, 1, problems.join('\n'))
  assert.match(problems[0], /declares capability 'habits\.write' but no gate call/)
})

test('a capability passed through a file-local constant is declared as the id it names', () => {
  const root = mkdtempSync(join(tmpdir(), 'access-local-'))
  mkdirSync(join(root, 'devices', 'pairing'), { recursive: true })
  const file = join(root, 'devices', 'pairing', 'route.ts')
  const body = [
    "const PAIR_CAPABILITY = 'devices.pair'",
    'export const POST = withRoute(async (req) => {',
    '  requirePrincipal(req, { capability: PAIR_CAPABILITY })',
    '  return Response.json({})',
    '})',
  ].join('\n')

  writeFileSync(
    file,
    handler("{ public: false, scope: 'actor', capability: 'devices.pair' }", body),
  )
  assert.deepEqual(checkTree(root), [])

  writeFileSync(file, handler("{ public: false, scope: 'actor' }", body))
  assert.match(checkTree(root)[0] ?? '', /leaves out 'devices\.pair'/)
})

test('a database handler declares the row capability its method asks for', () => {
  const root = mkdtempSync(join(tmpdir(), 'access-database-'))
  mkdirSync(join(root, 'databases', '[id]'), { recursive: true })
  const file = join(root, 'databases', '[id]', 'route.ts')
  const methods = (...names) =>
    names
      .map(
        (m) =>
          `export const ${m} = withRoute(async (req) => {\n  databaseScope(req)\n  return Response.json({})\n})`,
      )
      .join('\n')

  writeFileSync(
    file,
    handler("{ public: false, scope: 'workspace-member', capability: 'row.read' }", methods('GET')),
  )
  assert.deepEqual(checkTree(root), [])

  writeFileSync(
    file,
    handler(
      "{ public: false, scope: 'workspace-member', capabilities: ['row.read', 'row.write'] }",
      methods('GET', 'POST'),
    ),
  )
  assert.deepEqual(checkTree(root), [])

  // The method decides, so a POST that only reads needs a write key until the route says otherwise.
  writeFileSync(
    file,
    handler(
      "{ public: false, scope: 'workspace-member', capability: 'row.write' }",
      methods('POST'),
    ),
  )
  assert.deepEqual(checkTree(root), [])

  // A call that names the capability is the route's own decision, and it wins over the method.
  writeFileSync(
    file,
    handler(
      "{ public: false, scope: 'workspace-member', capability: 'audit.read' }",
      "export const GET = withRoute(async (req) => {\n  databaseScope(req, 'audit.read')\n  return Response.json({})\n})",
    ),
  )
  assert.deepEqual(checkTree(root), [])
})

test('a path in PUBLIC_ROUTES cannot be declared as one a member reaches', () => {
  const pages = 'apps/web/src/server/handlers/public/pages/[token]/route.ts'
  assert.equal(routeOf(pages), 'public/pages/[token]')
  assert.equal(isPublicPath('public/pages/[token]'), true)
  assert.equal(isPublicPath('preferences'), false)
  assert.equal(checkFile(pages, 'possession-credential'), null)
  assert.equal(
    checkFile('apps/web/src/server/handlers/f/[publicId]/submit/route.ts', 'possession-credential'),
    null,
  )
})

test('a constant named exactly CAPABILITY resolves, so a real gate is not read as absent', () => {
  const root = mkdtempSync(join(tmpdir(), 'access-decl-'))
  mkdirSync(join(root, 'intake'), { recursive: true })
  writeFileSync(
    join(root, 'intake', 'route.ts'),
    handler(
      "{ public: false, scope: 'actor', capability: 'platform.intake' }",
      "import { requirePrincipal } from '@/lib/auth'\nconst CAPABILITY = 'platform.intake'\nexport const GET = withRoute(async (req: Request) => {\n  requirePrincipal(req, { capability: CAPABILITY })\n  return Response.json({})\n})",
    ),
  )

  // The name pattern used to need a character before CAPABILITY, so this constant never resolved
  // and the gate looked absent: the fix for that was to delete a capability the route enforces.
  assert.deepEqual(checkTree(root), [])
})

test('a capability imported by a relative path resolves, not only an @/ import', () => {
  const root = mkdtempSync(join(tmpdir(), 'access-decl-'))
  mkdirSync(join(root, 'caps'), { recursive: true })
  mkdirSync(join(root, 'intake'), { recursive: true })
  writeFileSync(
    join(root, 'caps', 'identity.ts'),
    "export const PLATFORM_INTAKE_CAPABILITY = 'platform.intake'\n",
  )
  writeFileSync(
    join(root, 'intake', 'route.ts'),
    handler(
      "{ public: false, scope: 'actor', capability: 'platform.intake' }",
      "import { requirePrincipal } from '@/lib/auth'\nimport { PLATFORM_INTAKE_CAPABILITY } from '../caps/identity'\nexport const GET = withRoute(async (req: Request) => {\n  requirePrincipal(req, { capability: PLATFORM_INTAKE_CAPABILITY })\n  return Response.json({})\n})",
    ),
  )

  // Only `@/` imports were followed, so a relative import read as an absent gate. Both shapes are
  // ordinary in this tree, which is why they are pinned rather than left to the tree check.
  assert.deepEqual(checkTree(root), [])
})

test('a guard that takes its capability as an argument is read, not treated as asking nothing', () => {
  const root = mkdtempSync(join(tmpdir(), 'access-decl-'))
  mkdirSync(join(root, 'reader'), { recursive: true })
  writeFileSync(
    join(root, 'reader', 'route.ts'),
    handler(
      "{ public: false, scope: 'actor' }",
      "import { requirePrincipal } from '@/lib/auth'\nimport { sourceFor } from '@/server/handlers/reading/guard'\nexport const GET = withRoute(async (req: Request) => {\n  const principal = requirePrincipal(req)\n  const source = sourceFor(principal, 1, 'content.edit')\n  return Response.json({ source })\n})",
    ),
  )

  // `sourceFor` refuses a caller who does not hold the need it is given, and its name says nothing
  // about which one that is, so this file asked for `content.edit` while the check read it as
  // asking for nothing.
  const problems = checkTree(root)
  assert.equal(problems.length, 1, problems.join('\n'))
  assert.match(problems[0], /leaves out 'content\.edit', which its gate asks for/)
})

test('a guard default asks for its capability too, so a two-argument call still names one', () => {
  const root = mkdtempSync(join(tmpdir(), 'access-decl-'))
  mkdirSync(join(root, 'billing'), { recursive: true })
  writeFileSync(
    join(root, 'billing', 'route.ts'),
    handler(
      "{ public: false, scope: 'actor' }",
      "import { requirePrincipal } from '@/lib/auth'\nimport { resolveBillingWorkspace } from '@/server/handlers/billing/workspace'\nexport const GET = withRoute(async (req: Request) => {\n  const principal = requirePrincipal(req)\n  const { workspaceId } = resolveBillingWorkspace(principal, null)\n  return Response.json({ workspaceId })\n})",
    ),
  )

  // The capability is a defaulted parameter here, and a default refuses exactly as a passed value
  // does: eight billing routes asked `billing.view` on their GET half while declaring only manage.
  const problems = checkTree(root)
  assert.equal(problems.length, 1, problems.join('\n'))
  assert.match(problems[0], /leaves out 'billing\.view', which its gate asks for/)
})
