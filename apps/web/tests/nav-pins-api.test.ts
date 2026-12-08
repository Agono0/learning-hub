import { ownerHeaders, seatOwnerIn } from './helpers/principal'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'
process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'navpins-')), 'db.sqlite')
let pins: typeof import('@/server/handlers/nav/pins/route')
let pages: typeof import('@/server/handlers/pages/route')
let workspaces: typeof import('@/server/handlers/workspaces/route')
const req = (path: string, method = 'GET', body?: unknown, anonymous = false) =>
  new Request(`http://localhost/api/${path}`, {
    method,
    headers: {
      ...(anonymous ? { host: 'localhost', 'sec-fetch-site': 'same-origin' } : ownerHeaders()),
      ...(body === undefined ? {} : { 'content-type': 'application/json' }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
beforeAll(async () => {
  pins = await import('@/server/handlers/nav/pins/route')
  pages = await import('@/server/handlers/pages/route')
  workspaces = await import('@/server/handlers/workspaces/route')
})
it('pins, orders and unpins for the verified owner, and refuses anonymous callers', async () => {
  const w = await (
    await workspaces.POST(req('workspaces', 'POST', { action: 'create', name: 'Pins' }))
  ).json()
  await seatOwnerIn(w.workspace.id)
  const scope = `nav/pins?workspaceId=${w.workspace.id}`
  const mk = async (title: string) =>
    (await (await pages.POST(req(`pages?workspaceId=${w.workspace.id}`, 'POST', { title }))).json())
      .page.id as string
  const a = await mk('A')
  const b = await mk('B')
  expect((await pins.GET(req(scope, 'GET', undefined, true))).status).toBe(401)
  expect((await pins.GET(req('nav/pins'))).status).toBe(400)
  // A page that is not there answers 404, the answer every other page-addressed route gives it.
  expect((await pins.POST(req(scope, 'POST', { pageId: 'Z'.repeat(26) }))).status).toBe(404)
  await pins.POST(req(scope, 'POST', { pageId: a }))
  const second = await (await pins.POST(req(scope, 'POST', { pageId: b }))).json()
  expect(second.pins.map((p: { pageId: string }) => p.pageId)).toEqual([a, b])
  const moved = await (await pins.PATCH(req(scope, 'PATCH', { pageId: b, index: 0 }))).json()
  expect(moved.pins.map((p: { pageId: string }) => p.pageId)).toEqual([b, a])
  const gone = await (await pins.DELETE(req(scope, 'DELETE', { pageId: b }))).json()
  expect(gone.pins.map((p: { pageId: string }) => p.pageId)).toEqual([a])
  expect((await pins.PATCH(req(scope, 'PATCH', { pageId: b, index: 0 }))).status).toBe(404)
})
