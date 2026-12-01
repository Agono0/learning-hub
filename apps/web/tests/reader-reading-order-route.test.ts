/**
 * /api/reader/documents/:id/pages/:page/order (spec 18/07 RAX-003, migration 412), against an isolated temp
 * database: the owner comes from the verified session, a cross-site write is refused, a correction appends a
 * version, undo takes back the newest, and an order that would erase or repeat a block is refused.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-rax003-')), 'api.db')

let route: typeof import('@/server/handlers/reader/documents/[id]/pages/[page]/order/route')
let pair: typeof import('@/server/handlers/auth/pair/route')
let dbm: typeof import('@learning-hub/db')

beforeAll(async () => {
  dbm = await import('@learning-hub/db')
  route = await import('@/server/handlers/reader/documents/[id]/pages/[page]/order/route')
  pair = await import('@/server/handlers/auth/pair/route')
  await dbm.initDb({ path: process.env.LEARNING_HUB_DB })
})

const HEADERS = { host: 'localhost:3000', 'sec-fetch-site': 'same-origin' }
const ctx = (id = 'doc-1', page = '3') => ({ params: Promise.resolve({ id, page }) })

const get = (headers: Record<string, string> = {}) =>
  new Request('http://localhost:3000/api/reader/documents/doc-1/pages/3/order', {
    headers: { ...HEADERS, ...headers },
  })

const put = (body: unknown, headers: Record<string, string> = {}) =>
  new Request('http://localhost:3000/api/reader/documents/doc-1/pages/3/order', {
    method: 'PUT',
    headers: { ...HEADERS, 'content-type': 'application/json', ...headers },
    body: JSON.stringify(body),
  })

describe('identity', () => {
  it('refuses a read and a write with no session', async () => {
    expect((await route.GET(get(), ctx())).status).toBe(401)
    expect((await route.PUT(put({ blockIds: ['a'] }), ctx())).status).toBe(401)
  })
})

describe('with an owner session', () => {
  let cookie = ''

  beforeAll(async () => {
    const issued = dbm.issuePairing({ owner: { mode: 'fresh' }, issuedVia: 'cli' })
    const res = await pair.POST(
      new Request('http://localhost:3000/api/auth/pair', {
        method: 'POST',
        headers: { ...HEADERS, 'content-type': 'application/json' },
        body: JSON.stringify({ secret: issued.secret, deviceLabel: 'Test browser' }),
      }),
      { params: Promise.resolve({}) },
    )
    expect(res.status).toBe(201)
    const setCookie = res.headers.get('set-cookie') ?? ''
    cookie = setCookie.split(';')[0]!
  })

  it('refuses a write that comes from another site', async () => {
    const crossSite = await route.PUT(
      put(
        { blockIds: ['a'] },
        { cookie, 'sec-fetch-site': 'cross-site', origin: 'https://evil.example' },
      ),
      ctx(),
    )
    expect(crossSite.status).toBe(403)
    expect((await crossSite.json()).code).toBe('cross_site_write')
  })

  it('answers an uncorrected page with no current order', async () => {
    const res = await route.GET(get({ cookie }), ctx())
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body).toMatchObject({ documentId: 'doc-1', page: 3, current: null, versions: [] })
  })

  it('appends a correction as the first version', async () => {
    const res = await route.PUT(put({ blockIds: ['b2', 'b1', 'b3'] }, { cookie }), ctx())
    expect(res.status).toBe(201)
    const body = await res.json()
    expect(body.current).toMatchObject({ version: 1, blockIds: ['b2', 'b1', 'b3'] })
    expect(body.versions).toHaveLength(1)
  })

  it('keeps a second correction as a new version and reads the newest back', async () => {
    const res = await route.PUT(put({ blockIds: ['b3', 'b2', 'b1'] }, { cookie }), ctx())
    expect(res.status).toBe(201)
    expect((await res.json()).current).toMatchObject({ version: 2, blockIds: ['b3', 'b2', 'b1'] })
    const read = await (await route.GET(get({ cookie }), ctx())).json()
    expect(read.current.version).toBe(2)
    expect(read.versions.map((v: { version: number }) => v.version)).toEqual([2, 1])
  })

  it('takes the newest correction back and restores the one before it', async () => {
    const res = await route.PUT(put({ undo: true }, { cookie }), ctx())
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.current).toMatchObject({ blockIds: ['b2', 'b1', 'b3'] })
    // The undo is a version of its own, so the history stays whole and nothing is deleted.
    expect(body.current.version).toBe(3)
    expect(body.versions).toHaveLength(3)
  })

  it('has nothing to undo once the page is back to its detected order', async () => {
    expect((await route.PUT(put({ undo: true }, { cookie }), ctx())).status).toBe(200)
    const read = await (await route.GET(get({ cookie }), ctx())).json()
    expect(read.current).toBeNull()
    const empty = await route.PUT(put({ undo: true }, { cookie }), ctx())
    expect(empty.status).toBe(409)
    expect((await empty.json()).code).toBe('nothing_to_undo')
  })

  it('refuses an empty order, a repeated block, and both an order and an undo at once', async () => {
    const empty = await route.PUT(put({ blockIds: [] }, { cookie }), ctx())
    expect(empty.status).toBe(400)
    expect((await empty.json()).code).toBe('empty_order')

    const repeated = await route.PUT(put({ blockIds: ['a', 'b', 'a'] }, { cookie }), ctx())
    expect(repeated.status).toBe(400)
    expect((await repeated.json()).code).toBe('duplicate_block')

    const both = await route.PUT(put({ blockIds: ['a'], undo: true }, { cookie }), ctx())
    expect(both.status).toBe(400)
    expect((await both.json()).code).toBe('ambiguous_request')

    const neither = await route.PUT(put({}, { cookie }), ctx())
    expect(neither.status).toBe(400)
    expect((await neither.json()).code).toBe('missing_order')
  })

  it('refuses a page that is not a page number', async () => {
    const res = await route.GET(get({ cookie }), ctx('doc-1', '0'))
    expect(res.status).toBe(400)
    expect((await res.json()).code).toBe('invalid_page')
  })

  it('keeps pages of the same document apart', async () => {
    await route.PUT(put({ blockIds: ['p4a', 'p4b'] }, { cookie }), ctx('doc-1', '4'))
    const pageThree = await (await route.GET(get({ cookie }), ctx())).json()
    expect(pageThree.current).toBeNull()
  })
})
