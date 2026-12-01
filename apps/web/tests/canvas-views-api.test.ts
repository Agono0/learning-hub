/**
 * Canvas views routes (spec 05.46 KNW-593): list, create with the cap and
 * name rules, rename, move and delete over a real database.
 */
import { ownerHeaders } from './helpers/principal'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'canvasviews-')), 'db.sqlite')

let H: {
  canvas: typeof import('@/server/handlers/canvas/route')
  views: typeof import('@/server/handlers/canvas/[id]/views/route')
  view: typeof import('@/server/handlers/canvas/[id]/views/[viewId]/route')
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
const ctx = (id: string, viewId = 'x') => ({ params: Promise.resolve({ id, viewId }) })

beforeAll(async () => {
  H = {
    canvas: await import('@/server/handlers/canvas/route'),
    views: await import('@/server/handlers/canvas/[id]/views/route'),
    view: await import('@/server/handlers/canvas/[id]/views/[viewId]/route'),
  }
})

async function makeCanvas(): Promise<number> {
  const body = await (await H.canvas.POST(req('canvas', 'POST', { title: 'Board' }))).json()
  return body.canvas.id
}

it('creates, lists, renames and deletes views with the name rules', async () => {
  const id = await makeCanvas()
  const empty = await (await H.views.GET(req(`canvas/${id}/views`), ctx(String(id)))).json()
  expect(empty.views).toEqual([])

  const created = await H.views.POST(
    req(`canvas/${id}/views`, 'POST', { name: 'Overview', x: 0, y: 0, zoom: 1 }),
    ctx(String(id)),
  )
  expect(created.status).toBe(201)
  const { view } = await created.json()
  expect(view.name).toBe('Overview')

  // Duplicate name, case-insensitive, is refused.
  const dup = await H.views.POST(
    req(`canvas/${id}/views`, 'POST', { name: 'overview', x: 1, y: 1, zoom: 2 }),
    ctx(String(id)),
  )
  expect(dup.status).toBe(409)

  // A 41-character name is refused; 40 is the limit (rule 7).
  const long = await H.views.POST(
    req(`canvas/${id}/views`, 'POST', { name: 'x'.repeat(41), x: 1, y: 1, zoom: 2 }),
    ctx(String(id)),
  )
  expect(long.status).toBe(400)

  const renamed = await H.view.PATCH(
    req(`canvas/${id}/views/${view.id}`, 'PATCH', { name: 'Start here', zoom: 1.5 }),
    ctx(String(id), view.id),
  )
  expect(renamed.status).toBe(200)
  expect((await renamed.json()).view).toMatchObject({ name: 'Start here', zoom: 1.5 })

  const gone = await H.view.DELETE(
    req(`canvas/${id}/views/${view.id}`, 'DELETE'),
    ctx(String(id), view.id),
  )
  expect(gone.status).toBe(200)
  const after = await (await H.views.GET(req(`canvas/${id}/views`), ctx(String(id)))).json()
  expect(after.views).toEqual([])
  const missing = await H.view.DELETE(
    req(`canvas/${id}/views/${view.id}`, 'DELETE'),
    ctx(String(id), view.id),
  )
  expect(missing.status).toBe(404)
})

it('refuses the 21st view (rule 2)', async () => {
  const id = await makeCanvas()
  for (let i = 1; i <= 20; i++) {
    const res = await H.views.POST(
      req(`canvas/${id}/views`, 'POST', { name: `v${i}`, x: i, y: 0, zoom: 1 }),
      ctx(String(id)),
    )
    expect(res.status).toBe(201)
  }
  const over = await H.views.POST(
    req(`canvas/${id}/views`, 'POST', { name: 'v21', x: 0, y: 0, zoom: 1 }),
    ctx(String(id)),
  )
  expect(over.status).toBe(409)
  expect((await over.json()).error).toBe('cap')
})
