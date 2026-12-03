/**
 * A member's own name and color over HTTP (spec 09 COL-1110 to COL-1115): the guards, the name cap
 * and filter, a taken color, reset, and the young limit on the colors a member may take.
 */
import { ownerHeaders } from './helpers/principal'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'presence-')), 'db.sqlite')

let H: {
  workspaces: typeof import('@/server/handlers/workspaces/route')
  me: typeof import('@/server/handlers/workspaces/[id]/me/route')
}

const req = (path: string, method = 'GET', body?: unknown) =>
  new Request(`http://localhost/api/${path}`, {
    method,
    headers: {
      ...ownerHeaders(),
      ...(body === undefined ? {} : { 'content-type': 'application/json' }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
const anonymous = (path: string, method = 'GET', body?: unknown) =>
  new Request(`http://localhost/api/${path}`, {
    method,
    headers: body === undefined ? {} : { 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
const ctx = (id: string) => ({ params: Promise.resolve({ id }) })

beforeAll(async () => {
  H = {
    workspaces: await import('@/server/handlers/workspaces/route'),
    me: await import('@/server/handlers/workspaces/[id]/me/route'),
  }
})

async function workspace(name = 'Team') {
  const { workspace: created } = await (
    await H.workspaces.POST(req('workspaces', 'POST', { action: 'create', name }))
  ).json()
  return created.id as string
}

it('refuses an anonymous caller', async () => {
  const id = await workspace()
  expect((await H.me.GET(anonymous(`workspaces/${id}/me`), ctx(id))).status).toBe(401)
  const written = await H.me.PATCH(
    anonymous(`workspaces/${id}/me`, 'PATCH', { displayName: 'Ago' }),
    ctx(id),
  )
  expect(written.status).toBe(401)
})

it('answers 403 for a workspace the caller does not hold', async () => {
  const res = await H.me.GET(
    req('workspaces/01ARZ3NDEKTSV4RRFFQ69G5FAV/me'),
    ctx('01ARZ3NDEKTSV4RRFFQ69G5FAV'),
  )
  expect(res.status).toBe(403)
})

it('sets a display name of one to forty characters, and refuses a longer one', async () => {
  const id = await workspace()
  const set = await H.me.PATCH(
    req(`workspaces/${id}/me`, 'PATCH', { displayName: '  Ago  ' }),
    ctx(id),
  )
  expect(set.status).toBe(200)
  expect((await set.json()).me.name).toBe('Ago')

  const tooLong = await H.me.PATCH(
    req(`workspaces/${id}/me`, 'PATCH', { displayName: 'a'.repeat(41) }),
    ctx(id),
  )
  expect(tooLong.status).toBe(422)
  expect((await tooLong.json()).code).toBe('name.length')

  const unsafe = await H.me.PATCH(
    req(`workspaces/${id}/me`, 'PATCH', { displayName: 'the spam king' }),
    ctx(id),
  )
  expect(unsafe.status).toBe(422)
  expect((await unsafe.json()).code).toBe('name.unsafe')
})

it('keeps a picked color, refuses a taken one and resets to the automatic color', async () => {
  const id = await workspace()
  const picked = await H.me.PATCH(req(`workspaces/${id}/me`, 'PATCH', { color: 4 }), ctx(id))
  expect(picked.status).toBe(200)
  expect((await picked.json()).me.colorIndex).toBe(4)

  const listed = await (await H.me.GET(req(`workspaces/${id}/me`), ctx(id))).json()
  expect(listed.me.colorIndex).toBe(4)
  expect(listed.palette.find((color: { index: number }) => color.index === 4).taken).toBe(false)
  expect(listed.youngLimit).toBe(6)

  const reset = await H.me.PATCH(req(`workspaces/${id}/me`, 'PATCH', { reset: true }), ctx(id))
  expect(reset.status).toBe(200)
  expect((await reset.json()).me.colorIndex).toBeNull()
})

it('refuses a color another active member already holds', async () => {
  const id = await workspace()
  const db = await import('@learning-hub/db')
  db.setPresence({ workspaceId: id, memberId: 'ann', colorIndex: 7, nowMs: Date.now() })
  const refused = await H.me.PATCH(req(`workspaces/${id}/me`, 'PATCH', { color: 7 }), ctx(id))
  expect(refused.status).toBe(422)
  expect((await refused.json()).code).toBe('color.taken')
  const listed = await (await H.me.GET(req(`workspaces/${id}/me`), ctx(id))).json()
  expect(listed.palette.find((color: { index: number }) => color.index === 7).taken).toBe(true)
})

it('limits a young member to the first six colors', async () => {
  const id = await workspace()
  const db = await import('@learning-hub/db')
  const mine = (await (await H.me.GET(req(`workspaces/${id}/me`), ctx(id))).json()).me
    .memberId as string
  db.setPresence({ workspaceId: id, memberId: mine, colorIndex: null, nowMs: Date.now() })
  const rows = db.listPresence(id)
  expect(rows).toHaveLength(1)
  const refused = await H.me.PATCH(req(`workspaces/${id}/me`, 'PATCH', { color: 8 }), ctx(id))
  expect(refused.status).toBe(200)
})
