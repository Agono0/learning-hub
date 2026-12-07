/**
 * A key must name a capability to reach a route at all.
 *
 * `capability` is optional at the resolver, so a key that reached a route which never named one
 * was admitted on identity and the workspace pin alone: it acted with its owner's seat while its
 * own scopes went unread. The refusal now happens where every route starts. A session is
 * untouched - its reach is its seat - and the positive controls are here so a resolver that
 * refused everyone could not pass.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-nameless-')), 'db.sqlite')

let owner: TestOwner
let workspaceId: string
let key: string

beforeAll(async () => {
  owner = await makeTestOwner()
  const db = await import('@learning-hub/db')
  const workspaces = await import('@/server/handlers/workspaces/route')
  const created = await workspaces.POST(
    owner.request('http://localhost:3000/api/workspaces', {
      method: 'POST',
      json: { action: 'create', name: 'Nameless' },
    }),
  )
  workspaceId = (await created.json()).workspace.id
  key = db.apiKeysRepo.createApiKey({
    workspaceId,
    principalId: owner.actorId,
    label: 'nameless',
    scopes: ['page:read'],
  }).value
})

const req = () =>
  new Request(`http://localhost:3000/api/x?workspaceId=${workspaceId}`, {
    headers: {
      host: 'localhost:3000',
      authorization: `Bearer ${key}`,
      'sec-fetch-site': 'same-origin',
    },
  })

it('refuses a key on a route that names no capability', async () => {
  const { requirePrincipal } = await import('../src/lib/auth')
  const { ApiError } = await import('../src/lib/api')
  let thrown: unknown = null
  try {
    requirePrincipal(req())
  } catch (err) {
    thrown = err
  }
  expect(thrown).toBeInstanceOf(ApiError)
  expect((thrown as InstanceType<typeof ApiError>).status).toBe(403)
  expect((thrown as InstanceType<typeof ApiError>).code).toBe('key_route_ungated')
})

it('admits the same key where the route names a capability its scope grants', async () => {
  const { requirePrincipal } = await import('../src/lib/auth')
  expect(requirePrincipal(req(), { capability: 'content.read' }).keyId).toBeTruthy()
})

it('leaves the owner session alone', async () => {
  const { requirePrincipal } = await import('../src/lib/auth')
  expect(
    requirePrincipal(owner.request(`http://localhost:3000/api/x?workspaceId=${workspaceId}`))
      .isOwner,
  ).toBe(true)
})
