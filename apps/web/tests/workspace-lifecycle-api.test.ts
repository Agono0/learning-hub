import { ownerHeaders } from './helpers/principal'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'
process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'wslapi-')), 'db.sqlite')
let ws: typeof import('@/server/handlers/workspaces/[id]/route')
let list: typeof import('@/server/handlers/workspaces/route')
const req = (method: string, body?: unknown, anonymous = false) =>
  new Request('http://localhost/api/workspaces/x', {
    method,
    headers: {
      ...(anonymous ? { host: 'localhost', 'sec-fetch-site': 'same-origin' } : ownerHeaders()),
      ...(body === undefined ? {} : { 'content-type': 'application/json' }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
beforeAll(async () => {
  ws = await import('@/server/handlers/workspaces/[id]/route')
  list = await import('@/server/handlers/workspaces/route')
})
it('renames, deletes with the typed name, hides it, and restores', async () => {
  const w = (await (await list.POST(req('POST', { action: 'create', name: 'Study group' }))).json())
    .workspace
  const ctx = { params: Promise.resolve({ id: w.id }) }
  expect((await ws.PATCH(req('PATCH', { name: 'x' }, true), ctx)).status).toBe(401)
  expect((await ws.PATCH(req('PATCH', { name: 'Study crew' }), ctx)).status).toBe(200)
  expect((await ws.PATCH(req('PATCH', { name: ' ' }), ctx)).status).toBe(400)
  expect((await ws.DELETE(req('DELETE', { confirm: 'wrong' }), ctx)).status).toBe(400)
  const del = await ws.DELETE(req('DELETE', { confirm: 'study crew' }), ctx)
  expect(del.status).toBe(200)
  const names = (await (await list.GET(req('GET'))).json()).workspaces.map(
    (x: { id: string }) => x.id,
  )
  expect(names).not.toContain(w.id)
  expect((await ws.PATCH(req('PATCH', { name: 'again' }), ctx)).status).toBe(404)
  expect((await ws.POST(req('POST', { action: 'restore' }), ctx)).status).toBe(200)
  expect(
    (await (await list.GET(req('GET'))).json()).workspaces.map((x: { id: string }) => x.id),
  ).toContain(w.id)
})
