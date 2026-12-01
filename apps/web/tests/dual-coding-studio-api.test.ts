/** SPR-504: sketches are stored with a card, and exported cards are not duplicated. */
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

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-dcapi-')), 's.db')

let sketches: typeof import('../src/server/handlers/dual-coding/sketches/route')
let cardsRoute: typeof import('../src/server/handlers/dual-coding/cards/route')
const req = (url: string, body?: unknown) =>
  Req(url, {
    method: body ? 'POST' : 'GET',
    headers: { 'content-type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  })

beforeAll(async () => {
  sketches = await import('../src/server/handlers/dual-coding/sketches/route')
  cardsRoute = await import('../src/server/handlers/dual-coding/cards/route')
})

describe('/api/dual-coding/sketches', () => {
  it('round-trips a sketch and rejects an empty drawing', async () => {
    const url = 'http://localhost/api/dual-coding/sketches'
    const ok = await sketches.POST(
      req(url, { cardId: 3, concept: 'Hebb', elements: [{ id: 'e1' }] }),
    )
    expect(ok.status).toBe(201)
    const got = await (await sketches.GET(req(`${url}?cardId=3`))).json()
    expect(got.sketch.concept).toBe('Hebb')
    expect((await sketches.GET(req(`${url}?cardId=99`))).status).toBe(200)
    expect((await sketches.POST(req(url, { concept: 'x', elements: [] }))).status).toBe(400)
  })
})

describe('/api/dual-coding/cards', () => {
  it('exports once and skips on repeat', async () => {
    const url = 'http://localhost/api/dual-coding/cards'
    const payload = { cards: [{ id: 'schema1_c1', front: 'F', back: 'B', tags: ['t'] }] }
    expect(await (await cardsRoute.POST(req(url, payload))).json()).toMatchObject({
      created: 1,
      skipped: 0,
    })
    expect(await (await cardsRoute.POST(req(url, payload))).json()).toMatchObject({
      created: 0,
      skipped: 1,
    })
  })
})
