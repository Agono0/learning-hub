/**
 * The orphaned-thread review surface (spec PGS-311), through the web handlers.
 *
 * A thread whose anchored text an edit removed must still be readable and reanchorable: the list
 * carries the quote the panel shows, and the reanchor clears the mark and puts the thread back on a
 * range the reader picked. Both directions are checked here, plus the empty-range refusal.
 */
import { type Body } from './helpers/json'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-orphans-')), 'o.db')

vi.mock('@/lib/auth', () => ({
  requirePrincipal: () => ({ actorId: 'principal-a', via: 'session', workspaceId: null }),
  requireWorkspaceMember: (principal: unknown) => principal,
}))

type Route = { GET: (req: Request) => Promise<Response>; POST: (req: Request) => Promise<Response> }
let route: Route
let candidatesRoute: { GET: (req: Request) => Promise<Response> }
let dbm: typeof import('@learning-hub/db')
let workspaceId: string
let seq = 0

async function get(ws: string): Promise<{ status: number; json: Body }> {
  const res = await route.GET(
    new Request(`http://localhost/api/comments/orphans?workspaceId=${ws}`, { method: 'GET' }),
  )
  return { status: res.status, json: await res.json() }
}

async function candidates(ws: string, threadId: string): Promise<{ status: number; json: Body }> {
  const res = await candidatesRoute.GET(
    new Request(
      `http://localhost/api/comments/orphans/candidates?workspaceId=${ws}&threadId=${threadId}`,
      { method: 'GET' },
    ),
  )
  return { status: res.status, json: await res.json() }
}

async function post(body: unknown): Promise<{ status: number; json: Body }> {
  const res = await route.POST(
    new Request('http://localhost/api/comments/orphans', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    }),
  )
  return { status: res.status, json: await res.json() }
}

beforeAll(async () => {
  dbm = await import('@learning-hub/db')
  route = await import('../src/server/handlers/comments/orphans/route')
  candidatesRoute = await import('../src/server/handlers/comments/orphans/candidates/route')
  await dbm.initDb({ path: process.env.LEARNING_HUB_DB })
})

beforeEach(async () => {
  dbm.setDb(await dbm.initDb({ path: process.env.LEARNING_HUB_DB }))
  workspaceId = dbm.createPageWorkspace('Orphans', dbm.getDb()).id
})

function seedOrphan(): { threadId: string; pageId: string } {
  const page = dbm.createStoredPage(
    { workspaceId, title: 'Edited page', markdown: 'the quick brown fox' },
    dbm.getDb(),
  )
  const thread = dbm.createCommentThread(
    {
      id: `t-orphan-${++seq}`,
      workspaceId,
      pageId: page.id,
      blockId: 'b1',
      startOffset: 4,
      endOffset: 9,
      quote: 'quick',
      createdBy: 'someone',
    },
    { db: dbm.getDb(), now: 1_000 },
  )
  dbm.markCommentThreadOrphan(
    { id: thread.id, workspaceId: thread.workspaceId },
    { db: dbm.getDb(), now: 2_000 },
  )
  return { threadId: thread.id, pageId: page.id }
}

describe('orphaned comment threads', () => {
  it('lists an orphan with its quote and the two actions', async () => {
    const { threadId, pageId } = seedOrphan()
    const { status, json } = await get(workspaceId)
    expect(status).toBe(200)
    expect(json.orphans).toHaveLength(1)
    expect(json.orphans[0]).toMatchObject({
      threadId,
      pageId,
      pageTitle: 'Edited page',
      blockId: 'b1',
      view: { quote: 'quick', actions: ['reanchor', 'delete'] },
    })
  })

  it('leaves a live thread out of the list', async () => {
    const page = dbm.createStoredPage(
      { workspaceId, title: 'Live page', markdown: 'text' },
      dbm.getDb(),
    )
    dbm.createCommentThread(
      {
        id: `t-live-${++seq}`,
        workspaceId,
        pageId: page.id,
        blockId: 'b1',
        startOffset: 0,
        endOffset: 4,
        quote: 'text',
        createdBy: 'someone',
      },
      { db: dbm.getDb(), now: 1_000 },
    )
    const { json } = await get(workspaceId)
    expect(json.orphans).toEqual([])
  })

  it('reanchors an orphan and takes it off the list', async () => {
    const { threadId } = seedOrphan()
    const res = await post({ threadId, blockId: 'b2', startOffset: 10, endOffset: 15 })
    expect(res.status).toBe(200)
    expect(res.json.ok).toBe(true)
    expect(res.json.thread).toMatchObject({ blockId: 'b2', startOffset: 10, endOffset: 15 })
    const after = await get(workspaceId)
    expect(after.json.orphans).toEqual([])
  })

  it('refuses an empty range', async () => {
    const { threadId } = seedOrphan()
    const res = await post({ threadId, blockId: 'b2', startOffset: 10, endOffset: 10 })
    expect(res.status).toBe(422)
    expect(res.json.ok).toBe(false)
  })

  it('404s an unknown thread', async () => {
    const res = await post({ threadId: 'nope', blockId: 'b2', startOffset: 0, endOffset: 3 })
    expect(res.status).toBe(404)
  })
})

describe('reanchor candidates', () => {
  function seedIn(markdown: string, quote: string) {
    const page = dbm.createStoredPage({ workspaceId, title: 'Moved text', markdown }, dbm.getDb())
    const thread = dbm.createCommentThread(
      {
        id: `t-cand-${++seq}`,
        workspaceId,
        pageId: page.id,
        blockId: 'gone',
        startOffset: 0,
        endOffset: quote.length,
        quote,
        createdBy: 'someone',
      },
      { db: dbm.getDb(), now: 1_000 },
    )
    dbm.markCommentThreadOrphan(
      { id: thread.id, workspaceId: thread.workspaceId },
      { db: dbm.getDb(), now: 2_000 },
    )
    return thread.id
  }

  it('offers the ranges where the quote still appears, with previews', async () => {
    const threadId = seedIn('alpha quick beta quick gamma', 'quick')
    const { status, json } = await candidates(workspaceId, threadId)
    expect(status).toBe(200)
    expect(json.quote).toBe('quick')
    expect(json.candidates).toHaveLength(2)
    for (const candidate of json.candidates) {
      expect(candidate.endOffset - candidate.startOffset).toBe(5)
      expect(candidate.preview).toContain('quick')
    }
    expect(json.candidates[0].startOffset).toBeLessThan(json.candidates[1].startOffset)
  })

  it('names the block for each range when the quote sits in two blocks', async () => {
    const threadId = seedIn('alpha quick beta\n\nnothing here\n\ngamma quick delta', 'quick')
    const { json } = await candidates(workspaceId, threadId)
    expect(json.candidates.length).toBeGreaterThanOrEqual(2)
    const blockIds = json.candidates.map((c: { blockId: string }) => c.blockId)
    expect(new Set(blockIds).size).toBeGreaterThanOrEqual(2)
    for (const candidate of json.candidates) expect(candidate.blockId).toBeTruthy()
  })

  it('offers nothing when the quote is gone from the page', async () => {
    const threadId = seedIn('the text was rewritten entirely', 'quick')
    const { json } = await candidates(workspaceId, threadId)
    expect(json.candidates).toEqual([])
  })

  it('refuses a thread that is not orphaned', async () => {
    const page = dbm.createStoredPage({ workspaceId, title: 'Live', markdown: 'text' }, dbm.getDb())
    const thread = dbm.createCommentThread(
      {
        id: `t-cand-live-${++seq}`,
        workspaceId,
        pageId: page.id,
        blockId: 'b1',
        startOffset: 0,
        endOffset: 4,
        quote: 'text',
        createdBy: 'someone',
      },
      { db: dbm.getDb(), now: 1_000 },
    )
    const { status } = await candidates(workspaceId, thread.id)
    expect(status).toBe(409)
  })

  it('404s a thread of another workspace', async () => {
    const threadId = seedIn('alpha quick beta', 'quick')
    const other = dbm.createPageWorkspace('Elsewhere', dbm.getDb()).id
    const { status } = await candidates(other, threadId)
    expect(status).toBe(404)
  })
})
