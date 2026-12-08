/**
 * What the key-route table measures when a handler's gate is one call away.
 *
 * A route may name its capability in the handler's own body or hand it to a helper. The second shape
 * is the one that drifted: `terms/route.ts` split its gate into `readScope`/`writeScope`, each
 * naming `content.read`/`content.edit` on the first line, and the table recorded both methods as
 * `refuse` - "resolves an identity and nothing reads the key's scopes" - because the capability
 * reader looked for the capability at the call site and in imported helpers, and not in a helper the
 * file defines itself (#7408). The ratchet then refused a correct route and the only fix on offer
 * was to inline the gate.
 *
 * These cases hold the reading to the shape: a capability named in a same-file helper is the route's
 * capability, one hop only, and a helper that names none is still the identity-only route it was.
 */
import assert from 'node:assert/strict'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'

import { capabilityBoundsInOrder, policyOfBody } from './gen-key-route-policy.mjs'

const root = mkdtempSync(join(tmpdir(), 'key-route-policy-'))

/** A handler module with `helper` appended, and the body of its POST as the table reads it. */
function measure(name, helper, body = 'const workspaceId = sameFileHelper(req)') {
  const file = join(root, `${name}.ts`)
  writeFileSync(
    file,
    [
      "import { requirePrincipal } from '@/lib/auth'",
      '',
      'export const POST = withRoute(async (req: Request) => {',
      `  ${body}`,
      '  return Response.json({ ok: true })',
      '})',
      '',
      helper,
      '',
    ].join('\n'),
  )
  return policyOfBody(body, root, file)
}

test('a capability named in a same-file helper is the route capability', () => {
  assert.equal(
    measure(
      'named',
      "function sameFileHelper(req: Request) {\n  return requirePrincipal(req, { capability: 'content.edit' })\n}",
    ),
    'capability:content.edit',
  )
})

test('the same handler with the capability removed is identity-only, as it was', () => {
  assert.equal(
    measure(
      'unnamed',
      'function sameFileHelper(req: Request) {\n  return requirePrincipal(req)\n}',
    ),
    'refuse',
  )
})

test('the helper hop is one: a helper that only calls another helper names nothing', () => {
  const helper = [
    'function sameFileHelper(req: Request) {',
    '  return inner(req)',
    '}',
    '',
    "function inner(req: Request) {\n  return requirePrincipal(req, { capability: 'content.edit' })\n}",
  ].join('\n')
  assert.equal(
    measure('two-hops', helper, 'requirePrincipal(req)\n  const workspaceId = sameFileHelper(req)'),
    'refuse',
  )
})

test('the same-file helper keeps its call-site order beside a capability the body names', () => {
  const file = join(root, 'ordered.ts')
  writeFileSync(
    file,
    [
      'export const POST = withRoute(async (req: Request) => {',
      "  requirePrincipal(req, { capability: 'content.read' })",
      '  const workspaceId = sameFileHelper(req)',
      '})',
      '',
      "function sameFileHelper(req: Request) {\n  return requirePrincipal(req, { capability: 'content.edit' })\n}",
      '',
    ].join('\n'),
  )
  const body =
    "requirePrincipal(req, { capability: 'content.read' })\n  const workspaceId = sameFileHelper(req)"
  assert.deepEqual(capabilityBoundsInOrder(body, root, file), [
    'capability:content.read',
    'capability:content.edit',
  ])
})
