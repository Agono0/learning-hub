/**
 * GET /api/link-index/diagnostics is gated by the real `pageScope`: identity, then a seat in the
 * workspace the request names. A key pinned to another workspace is refused by `requireWorkspaceMember`
 * with `wrong_workspace`, and the test names that code so a refusal from some other check cannot
 * pass for it. The owner reading the same workspace is the positive control.
 *
 * `wrong_workspace` has two throw sites and this test reaches only the one inside
 * `requireWorkspaceMember`. The other (`lib/auth.ts:148`) fires only when `requirePrincipal` is given
 * `opts.workspaceId`, and `pageScope` passes no options, so it cannot fire on this route.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'linkscope-')), 'db.sqlite')

let route: typeof import('@/server/handlers/link-index/diagnostics/route')
let owner: TestOwner
let workspaceId: string
let otherKey: string

beforeAll(async () => {
  route = await import('@/server/handlers/link-index/diagnostics/route')
  owner = await makeTestOwner()
  const db = await import('@learning-hub/db')
  const workspaces = await import('@/server/handlers/workspaces/route')
  const created = await workspaces.POST(
    owner.request('http://localhost:3000/api/workspaces', {
      method: 'POST',
      json: { action: 'create', name: 'Scope' },
    }),
  )
  workspaceId = (await created.json()).workspace.id
  // A key pinned to a different workspace than the one the request names.
  const elsewhere = db.createWorkspace({
    name: 'Elsewhere',
    creatorId: owner.actorId,
    creatorEmail: 'owner@example.test',
    creatorLanguage: 'en',
  }).workspaceId
  otherKey = db.apiKeysRepo.createApiKey({
    workspaceId: elsewhere,
    principalId: owner.actorId,
    label: 'elsewhere',
    scopes: ['page:read'],
  }).value
})

const url = () => `http://localhost:3000/api/link-index/diagnostics?workspaceId=${workspaceId}`

it('lets the owner read the workspace (positive control)', async () => {
  expect((await route.GET(owner.request(url()))).status).toBe(200)
})

it('refuses a key pinned to another workspace with wrong_workspace', async () => {
  const res = await route.GET(
    new Request(url(), {
      headers: {
        host: 'localhost:3000',
        authorization: `Bearer ${otherKey}`,
        'sec-fetch-site': 'same-origin',
      },
    }),
  )
  expect(res.status).toBe(403)
  expect(JSON.stringify(await res.json())).toContain('wrong_workspace')
})

it('refuses a request with no credentials with 401', async () => {
  const res = await route.GET(new Request(url(), { headers: { host: 'localhost:3000' } }))
  expect(res.status).toBe(401)
})
