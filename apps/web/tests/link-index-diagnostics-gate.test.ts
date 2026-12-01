/**
 * The link index diagnostics route: reading the numbers is open to a member, and the three actions
 * that change the index (prune-orphans, rebuild-workspace, repair-corruption) need the
 * `link-index.manage` capability. A read-scoped key gets the read and a 403 on every action; a key cannot be minted with the
 * capability at all (it is not a known scope), so the actions are the owner's alone.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'linkgate-')), 'db.sqlite')

const ACTIONS = ['prune-orphans', 'rebuild-workspace', 'repair-corruption'] as const

let route: typeof import('@/server/handlers/link-index/diagnostics/route')
let owner: TestOwner
let workspaceId: string
let viewerKey: string
let keyWorkspaceId: string

beforeAll(async () => {
  route = await import('@/server/handlers/link-index/diagnostics/route')
  owner = await makeTestOwner()
  const db = await import('@learning-hub/db')
  const workspaces = await import('@/server/handlers/workspaces/route')
  const created = await workspaces.POST(
    owner.request('http://localhost:3000/api/workspaces', {
      method: 'POST',
      json: { action: 'create', name: 'Gate' },
    }),
  )
  workspaceId = (await created.json()).workspace.id
  // A key is pinned to an auth workspace; the owner holds a seat in it.
  keyWorkspaceId = db.createWorkspace({
    name: 'Gate keys',
    creatorId: owner.actorId,
    creatorEmail: 'owner@example.test',
    creatorLanguage: 'en',
  }).workspaceId
  const mint = (label: string, scopes: string[]) =>
    db.apiKeysRepo.createApiKey({
      workspaceId: keyWorkspaceId,
      principalId: owner.actorId,
      label,
      scopes,
    }).value
  viewerKey = mint('viewer', ['page:read'])
})

const url = () => `http://localhost:3000/api/link-index/diagnostics?workspaceId=${workspaceId}`
const asKey = (key: string, method: string, body?: unknown) =>
  new Request(`http://localhost:3000/api/link-index/diagnostics?workspaceId=${keyWorkspaceId}`, {
    method,
    headers: {
      host: 'localhost:3000',
      authorization: `Bearer ${key}`,
      'sec-fetch-site': 'same-origin',
      ...(body === undefined ? {} : { 'content-type': 'application/json' }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
const asOwner = (method: string, body?: unknown) =>
  owner.request(url(), { method, ...(body === undefined ? {} : { json: body }) })

it('does not let a key be minted with the manage capability', async () => {
  const db = await import('@learning-hub/db')
  expect(() =>
    db.apiKeysRepo.createApiKey({
      workspaceId: keyWorkspaceId,
      principalId: owner.actorId,
      label: 'm',
      scopes: ['link-index.manage'],
    }),
  ).toThrow(/Unknown scope/)
})

describe('read', () => {
  // GET is unchanged by this gate; only the owner read is asserted here.
  it('lets the owner read the numbers', async () => {
    expect((await route.GET(asOwner('GET'))).status).toBe(200)
  })
})

describe.each(ACTIONS)('%s', (action) => {
  it('is refused to a read-scoped key with 403 capability_missing', async () => {
    const res = await route.POST(asKey(viewerKey, 'POST', { action }))
    expect(res.status).toBe(403)
    expect(JSON.stringify(await res.json())).toContain('capability_missing')
  })
  it('is refused with 401 when nobody is signed in', async () => {
    const res = await route.POST(
      new Request(url(), {
        method: 'POST',
        headers: {
          host: 'localhost:3000',
          'sec-fetch-site': 'same-origin',
          'content-type': 'application/json',
        },
        body: JSON.stringify({ action }),
      }),
    )
    expect(res.status).toBe(401)
  })
  it('runs for the owner', async () => {
    expect((await route.POST(asOwner('POST', { action }))).status).toBe(200)
  })
})
