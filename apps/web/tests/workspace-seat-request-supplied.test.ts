/**
 * The other half of the cross-tenant class: a workspace id the request supplies, on a route that
 * has no seat check of its own.
 *
 * Each of these answered for a key pinned to workspace A naming workspace B, which is a workspace
 * with no row and therefore no seat for anyone. The assertion is the refusal; with the check
 * reverted each of the three answers 200, and the two writes change a row while they are at it.
 * The positive control at the end proves the same calls work for a key pinned to the workspace they
 * name, so a refusal here is the seat and not a broken fixture.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'
import { ownerActorId, ownerHeaders } from './helpers/principal'
import { seatWorkspace } from './helpers/workspace-fixture'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-rs-')), 'db.sqlite')

const A = 'ws-rs-a'
const B = 'ws-rs-stranger'
let keyA = ''
let keyB = ''
let formId = ''

async function mintKey(workspaceId: string): Promise<string> {
  const keys = await import('@/server/handlers/api-keys/route')
  const res = await keys.POST(
    new Request('http://localhost/api/api-keys', {
      method: 'POST',
      headers: { ...ownerHeaders(), 'content-type': 'application/json' },
      body: JSON.stringify({
        workspaceId,
        actorId: ownerActorId(),
        label: workspaceId,
        scopes: ['row:write'],
      }),
    }),
  )
  expect(res.status).toBe(201)
  return (await res.json()).value
}

beforeAll(async () => {
  seatWorkspace(A)
  seatWorkspace(B)
  keyA = await mintKey(A)
  keyB = await mintKey(B)
  const { createForm } = await import('@learning-hub/db')
  const form = createForm({
    databaseId: 'db_rs',
    workspaceId: B,
    ownerId: ownerActorId(),
    title: 'a form in B',
    settings: {},
  })
  formId = form.id
})

const call = (key: string, path: string, body?: unknown) =>
  new Request(`http://localhost${path}`, {
    method: body === undefined ? 'GET' : 'POST',
    headers: {
      authorization: `Bearer ${key}`,
      host: 'localhost',
      ...(body === undefined ? {} : { 'content-type': 'application/json' }),
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  })

const snapshotPost = async (key: string) =>
  (await import('@/server/handlers/snapshots/route')).POST(
    call(key, `/api/snapshots?workspaceId=${B}`, { action: 'set-keep', keepSource: true }),
  )

const overviewGet = async (key: string) =>
  (await import('@/server/handlers/access/overview/route')).GET(
    call(key, `/api/access/overview?workspaceId=${B}`),
  )

const publishPost = async (key: string) =>
  (await import('@/server/handlers/forms/[id]/publish/route')).POST(
    call(key, `/api/forms/${formId}/publish`, { actorId: ownerActorId() }),
  )

it('snapshots refuses a key pinned to another workspace', async () => {
  expect((await snapshotPost(keyA)).status).toBe(403)
})

it('access overview refuses a key pinned to another workspace', async () => {
  expect((await overviewGet(keyA)).status).toBe(403)
})

it('search library refuses a key pinned to another workspace', async () => {
  const { getDb, pageWorkspaces } = await import('@learning-hub/db')
  getDb().insert(pageWorkspaces).values({ id: B, name: 'B', createdAt: Date.now() }).run()
  const route = await import('@/server/handlers/search/library/route')
  expect((await route.GET(call(keyA, `/api/search/library?workspaceId=${B}&q=x`))).status).toBe(403)
})

it('forms publish answers not-found to a key pinned to another workspace', async () => {
  expect((await publishPost(keyA)).status).toBe(404)
})

it('the same calls work for a key pinned to the workspace they name', async () => {
  expect((await snapshotPost(keyB)).status).toBe(200)
  expect((await overviewGet(keyB)).status).toBe(200)
  expect(
    (
      await (
        await import('@/server/handlers/search/library/route')
      ).GET(call(keyB, `/api/search/library?workspaceId=${B}&q=x`))
    ).status,
  ).toBe(200)
  expect((await publishPost(keyB)).status).toBe(200)
})
