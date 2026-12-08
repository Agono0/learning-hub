/**
 * Ideas [id] handler contract: DELETE reports 404 when nothing was deleted
 * (parity with the headless server POST /ideas/delete) and 200 on a real
 * delete. A second delete of the same id is a 404, not a silent ok.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { eq } from 'drizzle-orm'
import { OwnerRequest as Request } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-ideas-api-')), 'a.db')

type IdHandler = {
  DELETE: (req: Request, ctx: { params: Promise<{ id: string }> }) => Promise<Response>
}
let handler: IdHandler
let db: typeof import('@learning-hub/db')
let listHandler: typeof import('../src/server/handlers/ideas/route')
let resurfaceHandler: typeof import('../src/server/handlers/ideas/resurface/route')

beforeAll(async () => {
  handler = (await import('../src/server/handlers/ideas/[id]/route')) as unknown as IdHandler
  listHandler = await import('../src/server/handlers/ideas/route')
  resurfaceHandler = await import('../src/server/handlers/ideas/resurface/route')
  db = await import('@learning-hub/db')
})

const ctx = (id: string) => ({ params: Promise.resolve({ id }) })
const del = (id: string) =>
  handler.DELETE(new Request(`http://localhost/api/ideas/${id}`, { method: 'DELETE' }), ctx(id))

describe('ideas/[id] DELETE', () => {
  it('returns 404 for a missing idea', async () => {
    const res = await del('9999')
    expect(res.status).toBe(404)
    const body = (await res.json()) as { error?: string }
    expect(body.error).toBe('not found')
  })

  it('deletes an existing idea and returns ok, then 404s on a repeat', async () => {
    const idea = db.createIdea(db.INSTALL_CONTENT_SCOPE, { title: 'delete me' })
    const res = await del(String(idea.id))
    expect(res.status).toBe(200)
    const body = (await res.json()) as { ok?: boolean }
    expect(body.ok).toBe(true)
    expect(db.getIdea(idea.id)).toBeNull()

    const again = await del(String(idea.id))
    expect(again.status).toBe(404)
  })
})

describe('ideas list pagination (IDE-114 rule 1)', () => {
  it('pages with limit and offset and reports the full total', async () => {
    for (const title of ['page one', 'page two', 'page three']) db.createIdea(db.INSTALL_CONTENT_SCOPE, { title })

    const first = await listHandler.GET(new Request('http://localhost/api/ideas?limit=2'))
    expect(first.status).toBe(200)
    const firstBody = (await first.json()) as {
      ideas: { id: number }[]
      total: number
      hasMore: boolean
      offset: number
    }
    expect(firstBody.ideas).toHaveLength(2)
    expect(firstBody.total).toBe(3)
    expect(firstBody.hasMore).toBe(true)
    expect(firstBody.offset).toBe(0)

    const second = await listHandler.GET(new Request('http://localhost/api/ideas?limit=2&offset=2'))
    const secondBody = (await second.json()) as {
      ideas: { id: number }[]
      total: number
      hasMore: boolean
    }
    expect(secondBody.ideas).toHaveLength(1)
    expect(secondBody.hasMore).toBe(false)
    expect(secondBody.ideas[0]!.id).not.toBe(firstBody.ideas[0]!.id)
  })

  it('rejects an out-of-range limit and a negative offset', async () => {
    const tooBig = await listHandler.GET(new Request('http://localhost/api/ideas?limit=500'))
    expect(tooBig.status).toBe(400)
    const negative = await listHandler.GET(new Request('http://localhost/api/ideas?offset=-1'))
    expect(negative.status).toBe(400)
  })
})

describe('ideas create limits match the headless server (IDE-114 rule 3)', () => {
  const post = (body: unknown) =>
    listHandler.POST(
      new Request('http://localhost/api/ideas', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(body),
      }),
    )

  it('accepts a title at the limit and rejects one over it', async () => {
    const ok = await post({ title: 'x'.repeat(200) })
    expect(ok.status).toBe(200)
    const tooLong = await post({ title: 'x'.repeat(201) })
    expect(tooLong.status).toBe(400)
  })

  it('rejects content over 20,000 characters and more than 20 tags', async () => {
    const longContent = await post({ title: 'content bound', content: 'y'.repeat(20_001) })
    expect(longContent.status).toBe(400)
    const manyTags = await post({
      title: 'tag bound',
      tags: Array.from({ length: 21 }, (_, i) => `tag-${i}`),
    })
    expect(manyTags.status).toBe(400)
  })
})

describe('ideas resurface route (IDE-110)', () => {
  it('returns only stale non-project ideas, most decayed first', async () => {
    const old = db.createIdea(db.INSTALL_CONTENT_SCOPE, { title: 'old seed' })
    const fresh = db.createIdea(db.INSTALL_CONTENT_SCOPE, { title: 'fresh seed' })
    const promoted = db.createIdea(db.INSTALL_CONTENT_SCOPE, { title: 'promoted idea' })
    const sixtyDaysAgo = new Date(Date.now() - 60 * 86_400_000).toISOString()
    const dbc = db.getDb()
    dbc
      .update(db.ideas)
      .set({ createdAt: sixtyDaysAgo, updatedAt: sixtyDaysAgo })
      .where(eq(db.ideas.id, old.id))
      .run()
    dbc.update(db.ideas).set({ stage: 'project' }).where(eq(db.ideas.id, promoted.id)).run()

    const res = await resurfaceHandler.GET(new Request('http://localhost/api/ideas/resurface'))
    expect(res.status).toBe(200)
    const body = (await res.json()) as {
      threshold: number
      ideas: { id: number; title: string; score: number }[]
    }
    expect(body.threshold).toBe(0.5)
    const ids = body.ideas.map((i) => i.id)
    expect(ids).toContain(old.id)
    expect(ids).not.toContain(fresh.id)
    expect(ids).not.toContain(promoted.id)
    const oldRow = body.ideas.find((i) => i.id === old.id)!
    expect(oldRow.score).toBeLessThan(0.5)
    // Sorted most decayed first.
    const scores = body.ideas.map((i) => i.score)
    expect([...scores].sort((a, b) => a - b)).toEqual(scores)
  })

  it('rejects a limit outside 1-20', async () => {
    const res = await resurfaceHandler.GET(
      new Request('http://localhost/api/ideas/resurface?limit=50'),
    )
    expect(res.status).toBe(400)
  })
})
