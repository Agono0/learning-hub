/**
 * PATCH /api/canvas/[id]: an edge has to join two items on the same canvas.
 *
 * The client fix for link mode stops the page writing an edge whose source is its own sentinel, but
 * the API was the other half of that defect: the edge schema asked only for non-empty strings, so
 * any id-shaped string was written verbatim and survived a reload. This is the second layer - a
 * payload naming an endpoint that is not on the canvas is refused with its own code, instead of a
 * row nobody can resolve.
 */
import { ownerHeaders } from './helpers/principal'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'canvas-edges-')), 'db.sqlite')

let H: {
  list: typeof import('@/server/handlers/canvas/route')
  one: typeof import('@/server/handlers/canvas/[id]/route')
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

const ctx = (id: string) => ({ params: Promise.resolve({ id }) })

beforeAll(async () => {
  H = {
    list: await import('@/server/handlers/canvas/route'),
    one: await import('@/server/handlers/canvas/[id]/route'),
  }
})

const card = (id: string) => ({ id, kind: 'note', text: id, x: 0, y: 0, w: 200 })

async function makeCanvas(): Promise<number> {
  const body = await (await H.list.POST(req('canvas', 'POST', { title: 'Board' }))).json()
  return body.canvas.id
}

const patch = (id: number, body: unknown) =>
  H.one.PATCH(req(`canvas/${id}`, 'PATCH', body), ctx(String(id)))

async function stored(id: number) {
  const body = await (await H.one.GET(req(`canvas/${id}`), ctx(String(id)))).json()
  return body.canvas as {
    items: { id: string }[]
    edges: { id: string; from: string; to: string }[]
  }
}

it('refuses an edge whose source is not an item on the canvas, and writes nothing', async () => {
  const id = await makeCanvas()
  const res = await patch(id, {
    items: [card('a'), card('b')],
    edges: [{ id: 'e1', from: 'pending', to: 'a' }],
  })
  expect(res.status).toBe(400)
  const body = await res.json()
  expect(body.code).toBe('canvas_edge_unknown_endpoint')
  expect(body.error).toBe('edge endpoint is not an item on this canvas')
  const row = await stored(id)
  expect(row.items).toEqual([])
  expect(row.edges).toEqual([])
})

it('accepts and stores an edge between two items', async () => {
  const id = await makeCanvas()
  const res = await patch(id, {
    items: [card('a'), card('b')],
    edges: [{ id: 'e1', from: 'a', to: 'b' }],
  })
  expect(res.status).toBe(200)
  const row = await stored(id)
  expect(row.items.map((item) => item.id)).toEqual(['a', 'b'])
  expect(row.edges).toEqual([{ id: 'e1', from: 'a', to: 'b' }])
})

it('checks a partial patch against the items already stored', async () => {
  const id = await makeCanvas()
  await patch(id, { items: [card('a'), card('b')] })
  expect((await patch(id, { edges: [{ id: 'e1', from: 'a', to: 'b' }] })).status).toBe(200)

  const stray = await patch(id, { edges: [{ id: 'e2', from: 'a', to: 'gone' }] })
  expect(stray.status).toBe(400)
  expect((await stray.json()).code).toBe('canvas_edge_unknown_endpoint')
})

it('refuses an edge to a card the same patch removes', async () => {
  const id = await makeCanvas()
  await patch(id, { items: [card('a'), card('b')] })
  const res = await patch(id, {
    items: [card('a')],
    edges: [{ id: 'e1', from: 'a', to: 'b' }],
  })
  expect(res.status).toBe(400)
  expect((await res.json()).code).toBe('canvas_edge_unknown_endpoint')
})
