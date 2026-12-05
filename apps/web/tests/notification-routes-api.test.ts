/** /api/notifications/routes over a temp database (spec 09 COL-394, COL-395, COL-455). */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { ownerHeaders } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-routes-')), 'api.db')

type Route = typeof import('@/server/handlers/notifications/routes/route')
let H: Route

const req = (qs: string, method = 'GET', body?: unknown, headers: Record<string, string> = {}) =>
  new Request(`http://localhost/api/notifications/routes${qs}`, {
    method,
    headers: { ...headers, ...(body === undefined ? {} : { 'content-type': 'application/json' }) },
    body: body === undefined ? undefined : JSON.stringify(body),
  })

const put = (body: unknown) => H.PUT(req('', 'PUT', body, ownerHeaders()))
const del = (qs: string) => H.DELETE(req(qs, 'DELETE', undefined, ownerHeaders()))
const list = async (qs = '') =>
  (await (await H.GET(req(qs, 'GET', undefined, ownerHeaders()))).json()) as {
    routes: { contentKind: string; contentKey: string; channel: string }[]
  }

beforeAll(async () => {
  H = await import('@/server/handlers/notifications/routes/route')
})

describe('/api/notifications/routes', () => {
  it('answers 401 with no credential', async () => {
    expect((await H.GET(req(''))).status).toBe(401)
    expect(
      (await H.PUT(req('', 'PUT', { contentKind: 'deck', contentKey: 'd1', channel: 'none' })))
        .status,
    ).toBe(401)
  })

  it('starts empty', async () => {
    expect((await list()).routes).toEqual([])
  })

  it('sets an override and reads it back', async () => {
    const saved = await put({ contentKind: 'deck', contentKey: 'deck-42', channel: 'none' })
    expect(saved.status).toBe(200)
    expect(await saved.json()).toMatchObject({
      ok: true,
      route: { contentKind: 'deck', contentKey: 'deck-42', channel: 'none' },
    })
    expect((await list()).routes).toEqual([
      { contentKind: 'deck', contentKey: 'deck-42', channel: 'none' },
    ])
  })

  it('replaces the channel rather than storing a second row', async () => {
    await put({ contentKind: 'deck', contentKey: 'deck-42', channel: 'push' })
    const routes = (await list()).routes
    expect(routes).toHaveLength(1)
    expect(routes[0]!.channel).toBe('push')
  })

  it('filters by kind of content', async () => {
    await put({ contentKind: 'page', contentKey: 'p7', channel: 'in_app' })
    expect((await list('?contentKind=page')).routes).toEqual([
      { contentKind: 'page', contentKey: 'p7', channel: 'in_app' },
    ])
    expect((await list()).routes).toHaveLength(2)
  })

  it('removes an override and reports whether a row was there', async () => {
    const gone = await del('?contentKind=deck&contentKey=deck-42')
    expect(await gone.json()).toMatchObject({ ok: true, removed: true })
    const again = await del('?contentKind=deck&contentKey=deck-42')
    expect(await again.json()).toMatchObject({ ok: true, removed: false })
    expect((await list()).routes).toHaveLength(1)
  })

  it('refuses an unknown channel, an unknown key and a missing key', async () => {
    expect((await put({ contentKind: 'deck', contentKey: 'd', channel: 'sms' })).status).toBe(400)
    expect(
      (await put({ contentKind: 'deck', contentKey: 'd', channel: 'push', ownerId: 'someone' }))
        .status,
    ).toBe(400)
    expect((await del('?contentKind=deck')).status).toBe(400)
  })
})
