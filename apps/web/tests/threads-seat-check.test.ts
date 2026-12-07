/**
 * POST /api/threads/[id]/resolve and /reopen settle the caller's seat on the thread's own workspace
 * before they write. A thread id from one workspace used to be enough to change a thread of another.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-seat-')), 's.db')

const seats = new Set<string>()
vi.mock('@/lib/auth', async () => {
  const { ApiError } = await import('@/lib/api')
  return {
    requirePrincipal: () => ({ actorId: 'caller', via: 'session', workspaceId: null }),
    requireWorkspaceMember: (principal: unknown, workspaceId: string) => {
      if (!seats.has(workspaceId)) throw new ApiError(403, 'not a member of this workspace')
      return principal
    },
  }
})

// The page grant has its own proof (threads-page-grant.test.ts and the roles test). This file is
// about the workspace seat, so the page check is a pass here and the seat refusal stays the subject.
vi.mock('../src/server/handlers/pages/route', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../src/server/handlers/pages/route')>()),
  requirePageAccess: () => undefined,
}))

type Post = { POST: (req: Request, ctx: { params: Promise<{ id: string }> }) => Promise<Response> }
let resolve: Post
let reopen: Post
let dbm: typeof import('@learning-hub/db')
let workspaceId: string
let n = 0

beforeAll(async () => {
  dbm = await import('@learning-hub/db')
  resolve = await import('../src/server/handlers/threads/[id]/resolve/route')
  reopen = await import('../src/server/handlers/threads/[id]/reopen/route')
})

beforeEach(async () => {
  dbm.setDb(await dbm.initDb({ path: process.env.LEARNING_HUB_DB }))
  seats.clear()
  workspaceId = dbm.createPageWorkspace('Seat', dbm.getDb()).id
})

function seed(): string {
  const db = dbm.getDb()
  const page = dbm.createStoredPage({ workspaceId, title: 'P', markdown: 'text' }, db)
  return dbm.createCommentThread(
    {
      id: `t-${++n}`,
      workspaceId,
      pageId: page.id,
      blockId: 'b1',
      startOffset: 0,
      endOffset: 4,
      quote: 'text',
      createdBy: 'author',
    },
    { db, now: 1_000 },
  ).id
}

const call = (route: Post, id: string) =>
  route.POST(new Request(`http://localhost/api/threads/${id}`, { method: 'POST' }), {
    params: Promise.resolve({ id }),
  })

describe('thread resolve and reopen settle the seat first', () => {
  it('refuses to resolve a thread of a workspace the caller has no seat in', async () => {
    const id = seed()
    expect((await call(resolve, id)).status).toBe(403)
    expect(dbm.findCommentThreadAnywhere(id)?.resolvedAt).toBeNull()
  })

  it('resolves and reopens once the caller has the seat', async () => {
    const id = seed()
    seats.add(workspaceId)
    expect((await call(resolve, id)).status).toBe(200)
    expect(dbm.findCommentThreadAnywhere(id)?.resolvedAt).not.toBeNull()
    expect((await call(reopen, id)).status).toBe(200)
    expect(dbm.findCommentThreadAnywhere(id)?.resolvedAt).toBeNull()
  })

  it('refuses to reopen a resolved thread without the seat, and leaves it resolved', async () => {
    const id = seed()
    dbm.resolveCommentThread({ id, workspaceId, actorId: 'x' }, { now: 5 })
    expect((await call(reopen, id)).status).toBe(403)
    expect(dbm.findCommentThreadAnywhere(id)?.resolvedAt).toBe(5)
  })

  it('answers 404 for an unknown thread before it checks any seat', async () => {
    expect((await call(resolve, 'nope')).status).toBe(404)
  })
})
