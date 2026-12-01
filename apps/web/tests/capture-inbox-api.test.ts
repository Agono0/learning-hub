import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { ownerHeaders } from './helpers/principal'

const Req = (u: string | URL, init: RequestInit = {}) =>
  new Request(u, {
    ...init,
    headers: { ...ownerHeaders(), ...(init.headers as Record<string, string> | undefined) },
  })
process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-capture-inbox-')), 'test.db')
let db: typeof import('@learning-hub/db')
let list: typeof import('../src/server/handlers/capture/items/route')
let accept: typeof import('../src/server/handlers/capture/items/[id]/accept/route')
let defer: typeof import('../src/server/handlers/capture/items/[id]/defer/route')
let discard: typeof import('../src/server/handlers/capture/items/[id]/discard/route')
let restore: typeof import('../src/server/handlers/capture/items/[id]/restore/route')
let deckId: number
beforeAll(async () => {
  db = await import('@learning-hub/db')
  list = await import('../src/server/handlers/capture/items/route')
  accept = await import('../src/server/handlers/capture/items/[id]/accept/route')
  defer = await import('../src/server/handlers/capture/items/[id]/defer/route')
  discard = await import('../src/server/handlers/capture/items/[id]/discard/route')
  restore = await import('../src/server/handlers/capture/items/[id]/restore/route')
  deckId = db.getDb().insert(db.decks).values({ name: 'API deck' }).returning().all()[0]!.id
})
const post = (
  h: { POST: (r: Request, c: { params: Promise<{ id: string }> }) => Promise<Response> },
  id: number | string,
  body?: unknown,
  raw?: string,
) =>
  h.POST(
    Req('http://localhost/x', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: raw ?? JSON.stringify(body ?? {}),
    }),
    { params: Promise.resolve({ id: String(id) }) },
  )
const get = (q = '') => list.GET(Req(`http://localhost/api/capture/items${q}`))

describe('capture inbox API', () => {
  it('lists new captures and rejects a bad state with 400', async () => {
    const c = db.createQuickCapture({ text: 'api one' })
    const body = await (await get('?state=new')).json()
    expect(body.items.map((i: { id: number }) => i.id)).toContain(c.id)
    expect((await get('?state=bogus')).status).toBe(400)
  })

  it('accepts as a card with an explicit deck and answers 409 on repeat', async () => {
    const c = db.createQuickCapture({ text: 'api card' })
    const ok = await post(accept, c.id, { destination: 'card', deckId, front: 'Q', back: 'A' })
    expect(ok.status).toBe(200)
    expect((await ok.json()).item.id).toBe(c.id)
    const again = await post(accept, c.id, { destination: 'card', deckId, front: 'Q', back: 'A' })
    expect(again.status).toBe(409)
  })

  it('maps 400, 404 and invalid input', async () => {
    const c = db.createQuickCapture({ text: 'api errors' })
    expect(
      (await post(accept, c.id, { destination: 'card', deckId, front: 'Q', back: ' ' })).status,
    ).toBe(400)
    expect(
      (await post(accept, c.id, { destination: 'card', deckId: 424242, front: 'Q', back: 'A' }))
        .status,
    ).toBe(404)
    expect((await post(accept, 999999, { destination: 'note' })).status).toBe(404)
    expect((await post(accept, c.id, { destination: 'card', front: 'Q', back: 'A' })).status).toBe(
      400,
    )
    expect((await post(accept, c.id, undefined, 'not json')).status).toBe(400)
    expect((await post(accept, 'abc', { destination: 'note' })).status).toBe(400)
  })

  it('defers, discards and restores', async () => {
    const c = db.createQuickCapture({ text: 'api flow' })
    expect((await post(defer, c.id, { date: '2000-01-01', today: '1999-12-31' })).status).toBe(200)
    expect((await post(defer, c.id, { date: '2000-03-01', today: '2000-01-01' })).status).toBe(400)
    expect((await post(discard, c.id, {})).status).toBe(200)
    expect((await post(restore, c.id, {})).status).toBe(200)
    expect((await post(restore, c.id, {})).status).toBe(409)
  })
})
