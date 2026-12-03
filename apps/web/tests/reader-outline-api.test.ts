/** /api/reader/documents/:id/outline against an isolated temp database. CI only. */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { ownerHeaders } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-ol-')), 'api.db')

type Outline = typeof import('@/server/handlers/reader/documents/[documentId]/outline/route')
let O: Outline

beforeAll(async () => {
  O = await import('@/server/handlers/reader/documents/[documentId]/outline/route')
})

const ctx = (documentId: string) => ({ params: Promise.resolve({ documentId }) })
const base = (path = '/outline') => `http://localhost/api/reader/documents/7${path}`
const get = (headers: Record<string, string> = ownerHeaders()) => new Request(base(), { headers })
const put = (json: unknown, headers: Record<string, string> = ownerHeaders()) =>
  new Request(base(), {
    method: 'PUT',
    headers: { 'content-type': 'application/json', ...headers },
    body: JSON.stringify(json),
  })

describe('owner gate', () => {
  it('401s without credentials', async () => {
    expect((await O.GET(new Request(base()), ctx('7'))).status).toBe(401)
    expect((await O.PUT(put({ nodes: [] }, {}), ctx('7'))).status).toBe(401)
  })

  it('403s a cross-site write and 400s a bad document id', async () => {
    const cross = { ...ownerHeaders(), 'sec-fetch-site': 'cross-site' }
    expect((await O.PUT(put({ nodes: [] }, cross), ctx('7'))).status).toBe(403)
    expect((await O.GET(get(), ctx('0'))).status).toBe(400)
  })
})

describe('outline storage', () => {
  it('has no outline before one is stored', async () => {
    const body = (await (await O.GET(get(), ctx('7'))).json()) as { outline: unknown }
    expect(body.outline).toBeNull()
  })

  it('stores the tree and reads it back', async () => {
    const nodes = [{ title: 'Chapter 1', page: 1, children: [{ title: 'A', page: 2 }] }]
    const saved = await O.PUT(put({ nodes, pageCount: 20 }), ctx('7'))
    expect(saved.status).toBe(200)
    const body = (await (await O.GET(get(), ctx('7'))).json()) as {
      outline: { nodes: unknown[]; pageCount: number | null }
    }
    expect(body.outline.pageCount).toBe(20)
    expect(body.outline.nodes).toHaveLength(1)
  })

  it('replaces the tree on re-ingest', async () => {
    await O.PUT(put({ nodes: [{ title: 'Old', page: 1 }] }), ctx('7'))
    await O.PUT(put({ nodes: [{ title: 'New', page: 4 }] }), ctx('7'))
    const body = (await (await O.GET(get(), ctx('7'))).json()) as {
      outline: { nodes: { title: string }[] }
    }
    expect(body.outline.nodes.map((n) => n.title)).toEqual(['New'])
  })

  it('400s a node without a title and an oversized tree', async () => {
    expect((await O.PUT(put({ nodes: [{ page: 1 }] }), ctx('7'))).status).toBe(400)
    const many = Array.from({ length: 600 }, (_, i) => ({ title: `T${i}`, page: 1 }))
    expect((await O.PUT(put({ nodes: many }), ctx('7'))).status).toBe(400)
  })
})
