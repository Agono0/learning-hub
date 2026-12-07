/**
 * POST /api/threads/[id]/resolve and /reopen must ask for content.comment on the thread's page, as
 * the pages-scoped pair does. A seat in the workspace is not a grant on the page: a viewer holds a
 * seat and may not comment, so before this check a viewer could resolve or reopen any thread by id.
 *
 * Pure logic: auth, the page check and the repo are replaced, so this proves the handler asks the
 * question and stops on a refusal. tests/threads-page-grant-db.test.ts runs the real roles.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

const calls: unknown[][] = []
let refuse = false
const resolveThread = vi.fn(() => ({ id: 't1' }))
const reopenThread = vi.fn(() => ({ id: 't1' }))

vi.mock('@learning-hub/db/repos/comments', () => ({
  findCommentThreadAnywhere: () => ({ id: 't1', workspaceId: 'w1', pageId: 'p1' }),
  resolveCommentThread: (...a: unknown[]) => resolveThread(...(a as [])),
  reopenCommentThread: (...a: unknown[]) => reopenThread(...(a as [])),
}))
vi.mock('@/lib/auth', () => ({
  requirePrincipal: () => ({ actorId: 'viewer', via: 'session', workspaceId: null }),
  requireWorkspaceMember: (p: unknown) => p,
}))
vi.mock('../src/server/handlers/pages/_collab', async () => {
  const { ApiError } = await import('@/lib/api')
  return {
    notFound: (what: string) => {
      throw new ApiError(404, `${what} not found`)
    },
    routeId: async (ctx: { params: Promise<{ id: string }> }) => (await ctx.params).id,
    requirePageAccess: (...a: unknown[]) => {
      calls.push(a)
      if (refuse) throw new ApiError(404, 'Page not found')
    },
  }
})

type Post = { POST: (req: Request, ctx: { params: Promise<{ id: string }> }) => Promise<Response> }
const call = (r: Post) =>
  r.POST(new Request('http://localhost/api/threads/t1/x', { method: 'POST' }), {
    params: Promise.resolve({ id: 't1' }),
  })

beforeEach(() => {
  calls.length = 0
  refuse = false
  resolveThread.mockClear()
  reopenThread.mockClear()
})

describe.each([
  ['resolve', () => import('../src/server/handlers/threads/[id]/resolve/route'), resolveThread],
  ['reopen', () => import('../src/server/handlers/threads/[id]/reopen/route'), reopenThread],
] as const)('threads/[id]/%s', (_name, load, write) => {
  it('asks for content.comment as a write on the thread page and workspace', async () => {
    const res = await call(await load())
    expect(res.status).toBe(200)
    expect(calls).toHaveLength(1)
    expect(calls[0]!.slice(1)).toEqual(['w1', 'p1', 'content.comment', 'write'])
  })

  it('does not write when the page check refuses', async () => {
    refuse = true
    const res = await call(await load())
    expect(res.status).toBe(404)
    expect(write).not.toHaveBeenCalled()
  })
})
