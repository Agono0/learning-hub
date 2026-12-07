/** /api/reader/documents/:id position, bookmarks and pages against an isolated temp database. CI only. */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { ownerHeaders } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-rs-')), 'api.db')

type Position = typeof import('@/server/handlers/reader/documents/[id]/position/route')
type Bookmarks = typeof import('@/server/handlers/reader/documents/[id]/bookmarks/route')
type Pages = typeof import('@/server/handlers/reader/documents/[id]/pages/route')
let P: Position
let B: Bookmarks
let T: Pages
/** A real source row: each route checks the caller's seat in the source's workspace first. */
let sourceId = 0

beforeAll(async () => {
  P = await import('@/server/handlers/reader/documents/[id]/position/route')
  B = await import('@/server/handlers/reader/documents/[id]/bookmarks/route')
  T = await import('@/server/handlers/reader/documents/[id]/pages/route')
  ownerHeaders()
  const dbm = await import('@learning-hub/db')
  sourceId = dbm.createSource({ title: 'Reader document', content: 'Page one. Page two.' }).id
})

const ctx = (id: string = String(sourceId)) => ({ params: Promise.resolve({ id }) })
const base = (path: string) => `http://localhost/api/reader/documents/${sourceId}${path}`
const send = (
  path: string,
  method: string,
  json: unknown,
  headers: Record<string, string> = ownerHeaders(),
) =>
  new Request(base(path), {
    method,
    headers: { 'content-type': 'application/json', ...headers },
    body: JSON.stringify(json),
  })
const word = (text: string, x: number, y: number) => ({ text, x, y, w: 0.1, h: 0.02 })

describe('owner gate', () => {
  it('401s every method without credentials', async () => {
    const bare = new Request(base('/position'))
    expect((await P.GET(bare, ctx())).status).toBe(401)
    expect((await P.PUT(send('/position', 'PUT', { page: 1 }, {}), ctx())).status).toBe(401)
    expect((await B.GET(new Request(base('/bookmarks')), ctx())).status).toBe(401)
    expect(
      (await B.POST(send('/bookmarks', 'POST', { key: 'b1', page: 1 }, {}), ctx())).status,
    ).toBe(401)
    expect((await B.DELETE(send('/bookmarks', 'DELETE', { key: 'b1' }, {}), ctx())).status).toBe(
      401,
    )
    expect((await T.GET(new Request(base('/pages')), ctx())).status).toBe(401)
    expect((await T.PUT(send('/pages', 'PUT', { pages: [] }, {}), ctx())).status).toBe(401)
  })

  it('403s a cross-site write and 400s a bad document id', async () => {
    const cross = { ...ownerHeaders(), 'sec-fetch-site': 'cross-site' }
    expect((await P.PUT(send('/position', 'PUT', { page: 1 }, cross), ctx())).status).toBe(403)
    expect(
      (await P.GET(new Request(base('/position'), { headers: ownerHeaders() }), ctx('abc'))).status,
    ).toBe(400)
  })
})

describe('position', () => {
  it('has none before the first save', async () => {
    const res = await P.GET(new Request(base('/position'), { headers: ownerHeaders() }), ctx())
    expect(((await res.json()) as { position: null }).position).toBeNull()
  })

  it('saves one and reads it back, clamped into the document', async () => {
    const saved = await P.PUT(
      send('/position', 'PUT', { page: 500, fraction: 0.5, pageCount: 10 }),
      ctx(),
    )
    expect(saved.status).toBe(200)
    const body = (await saved.json()) as { position: { page: number } }
    expect(body.position.page).toBe(10)
    const read = (await (
      await P.GET(new Request(base('/position'), { headers: ownerHeaders() }), ctx())
    ).json()) as { position: { page: number; fraction: number } }
    expect(read.position.page).toBe(10)
    expect(read.position.fraction).toBeCloseTo(0.5)
  })

  it('refuses a page that is not a page', async () => {
    const res = await P.PUT(send('/position', 'PUT', { page: -1 }), ctx())
    expect(res.status).toBe(400)
  })
})

describe('bookmarks', () => {
  it('adds one, answers 200 for a repeated key, and lists in reading order', async () => {
    expect(
      (await B.POST(send('/bookmarks', 'POST', { key: 'b1', page: 5 }), ctx())).status,
    ).toBe(201)
    const again = await B.POST(send('/bookmarks', 'POST', { key: 'b1', page: 9 }), ctx())
    expect(again.status).toBe(200)
    expect(((await again.json()) as { created: boolean }).created).toBe(false)
    await B.POST(send('/bookmarks', 'POST', { key: 'b2', page: 2, label: 'Chapter 2' }), ctx())
    const list = (await (
      await B.GET(new Request(base('/bookmarks'), { headers: ownerHeaders() }), ctx())
    ).json()) as { bookmarks: { page: number; label: string | null }[] }
    expect(list.bookmarks.map((b) => b.page)).toEqual([2, 5])
    expect(list.bookmarks[0]?.label).toBe('Chapter 2')
  })

  it('removes once, then 404s', async () => {
    expect((await B.DELETE(send('/bookmarks', 'DELETE', { key: 'b2' }), ctx())).status).toBe(200)
    expect((await B.DELETE(send('/bookmarks', 'DELETE', { key: 'b2' }), ctx())).status).toBe(404)
  })
})

describe('page text', () => {
  it('stores pages and lists them in order with their state', async () => {
    const res = await T.PUT(
      send('/pages', 'PUT', {
        pages: [
          { page: 2, words: [] },
          { page: 1, words: [word('hello', 0.1, 0.1), word('world', 0.3, 0.1)] },
        ],
      }),
      ctx(),
    )
    expect(res.status).toBe(200)
    const list = (await (
      await T.GET(new Request(base('/pages'), { headers: ownerHeaders() }), ctx())
    ).json()) as { pages: { page: number; text: string; state: string }[] }
    expect(list.pages.map((p) => p.page)).toEqual([1, 2])
    expect(list.pages[0]?.text).toBe('hello world')
    expect(list.pages[1]?.state).toBe('image-only')
  })

  it('refuses an empty batch', async () => {
    expect((await T.PUT(send('/pages', 'PUT', { pages: [] }), ctx())).status).toBe(400)
  })
})
