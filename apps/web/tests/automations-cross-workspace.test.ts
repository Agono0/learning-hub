/**
 * The cross-tenant hole in the automation rule routes, proved from the attacker's side.
 *
 * `owned()` compared the rule's workspace with the one the caller named and answered 404 on a
 * mismatch. That proves the rule belongs to the workspace named; it says nothing about whether the
 * caller does. A key pinned to workspace A could therefore name workspace B's id and read, rewrite
 * or delete B's rule. `requireRuleWorkspace` is the seat check that closes it, and these tests fail
 * on revert: with the guard removed, each refusal below answers 200 and B's rule.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'
import { automationsRepo } from '@learning-hub/db'
import { ownerActorId, ownerHeaders } from './helpers/principal'
import { seatWorkspace } from './helpers/workspace-fixture'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-xws-')), 'db.sqlite')

const A = 'ws-attacker'
const B = 'ws-victim'

const session = (path: string, method = 'GET', body?: unknown) =>
  new Request(`http://localhost/api/${path}`, {
    method,
    headers: {
      ...ownerHeaders(),
      ...(body === undefined ? {} : { 'content-type': 'application/json' }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
const bearer = (path: string, method = 'GET', body?: unknown) =>
  new Request(`http://localhost/api/${path}`, {
    method,
    headers: {
      authorization: `Bearer ${key}`,
      host: 'localhost',
      ...(body === undefined ? {} : { 'content-type': 'application/json' }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
const ctx = (id: string) => ({ params: Promise.resolve({ id }) })

const draft = (name: string) => ({
  name,
  trigger: { type: 'event', event: 'quest.completed' },
  conditions: [],
  actions: [{ type: 'send_notification', params: { title: name } }],
})

let key = ''
let autoId: typeof import('@/server/handlers/automations/[id]/route')
let enable: typeof import('@/server/handlers/automations/[id]/enable/route')

beforeAll(async () => {
  autoId = await import('@/server/handlers/automations/[id]/route')
  enable = await import('@/server/handlers/automations/[id]/enable/route')
  const keys = await import('@/server/handlers/api-keys/route')
  seatWorkspace(A)
  seatWorkspace(B)
  // A key minted for workspace A and pinned to it: the credential whose reach the pin describes.
  const res = await keys.POST(
    session('api-keys', 'POST', {
      workspaceId: A,
      actorId: ownerActorId(),
      label: 'workspace A',
      scopes: ['row:write'],
    }),
  )
  expect(res.status).toBe(201)
  key = (await res.json()).value
})

it('refuses a principal from another workspace naming this one, and serves its own rule', async () => {
  const victimRule = automationsRepo.createRule({
    workspaceId: B,
    ownerId: ownerActorId(),
    draft: draft('victim'),
  })

  const attack = await autoId.GET(
    bearer(`automations/${victimRule.id}?workspaceId=${B}`),
    ctx(victimRule.id),
  )
  // A key pinned to A that names B is refused at the read seam with 403 `wrong_workspace`, before
  // the route runs: the refusal is about the key's own pin, not about B. The ghost request below
  // proves that - a workspace id that does not exist answers identically, so this status cannot be
  // used to learn which workspaces exist.
  expect(attack.status).toBe(403)
  expect(((await attack.clone().json()) as { code?: string }).code).toBe('wrong_workspace')
  const ghost = await autoId.GET(
    bearer(`automations/${victimRule.id}?workspaceId=ws-does-not-exist`),
    ctx(victimRule.id),
  )
  expect(ghost.status).toBe(attack.status)
  expect(((await ghost.json()) as { code?: string }).code).toBe('wrong_workspace')

  const ownRule = automationsRepo.createRule({
    workspaceId: A,
    ownerId: ownerActorId(),
    draft: draft('mine'),
  })
  const own = await autoId.GET(
    bearer(`automations/${ownRule.id}?workspaceId=${A}`),
    ctx(ownRule.id),
  )
  expect(own.status).toBe(200)
  expect((await own.json()).rule.id).toBe(ownRule.id)
})

it('refuses a cross-workspace enable, which would have rewritten the victim rule', async () => {
  const victimRule = automationsRepo.createRule({
    workspaceId: B,
    ownerId: ownerActorId(),
    draft: draft('victim enable'),
  })
  const res = await enable.POST(
    bearer(`automations/${victimRule.id}/enable`, 'POST', { workspaceId: B, enabled: true }),
    ctx(victimRule.id),
  )
  // Same refusal as the read above, and the same reason it leaks nothing: the pin is what answers.
  expect(res.status).toBe(403)
  expect(((await res.clone().json()) as { code?: string }).code).toBe('wrong_workspace')
  expect(automationsRepo.getRule(victimRule.id)?.enabled).toBe(false)
})

it('refuses a cross-workspace delete and leaves the rule in place', async () => {
  const victimRule = automationsRepo.createRule({
    workspaceId: B,
    ownerId: ownerActorId(),
    draft: draft('victim delete'),
  })
  const res = await autoId.DELETE(
    bearer(`automations/${victimRule.id}?workspaceId=${B}`, 'DELETE'),
    ctx(victimRule.id),
  )
  expect(res.status).toBe(403)
  expect(((await res.clone().json()) as { code?: string }).code).toBe('wrong_workspace')
  expect(automationsRepo.getRule(victimRule.id)).toBeDefined()
})
