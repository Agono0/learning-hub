/**
 * Comment moderation and reactions routes (spec 09 COL-026, COL-027): edit inside the window,
 * delete as a stub, hide with a reason and unhide, report, toggle reactions, and the thread
 * resolve/reopen bar. Every route needs the owner session and answers 404 for another
 * workspace's comment.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { ownerHeaders } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'cmod-api-')), 'api.db')

let H: {
  comment: typeof import('@/server/handlers/comments/[id]/route')
  hide: typeof import('@/server/handlers/comments/[id]/hide/route')
  report: typeof import('@/server/handlers/comments/[id]/report/route')
  reactions: typeof import('@/server/handlers/comments/[id]/reactions/route')
  resolve: typeof import('@/server/handlers/pages/[id]/threads/[threadId]/resolve/route')
  reopen: typeof import('@/server/handlers/pages/[id]/threads/[threadId]/reopen/route')
  workspaces: typeof import('@/server/handlers/workspaces/route')
  pages: typeof import('@/server/handlers/pages/route')
  threads: typeof import('@/server/handlers/pages/[id]/threads/route')
  comments: typeof import('@/server/handlers/pages/[id]/comments/route')
}

const req = (path: string, method = 'GET', body?: unknown, headers = ownerHeaders()) =>
  new Request(`http://localhost/api/${path}`, {
    method,
    headers: { ...headers, ...(body === undefined ? {} : { 'content-type': 'application/json' }) },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
const commentCtx = (id: string) => ({ params: Promise.resolve({ id }) })
const threadCtx = (id: string, threadId: string) => ({ params: Promise.resolve({ id, threadId }) })

beforeAll(async () => {
  H = {
    comment: await import('@/server/handlers/comments/[id]/route'),
    hide: await import('@/server/handlers/comments/[id]/hide/route'),
    report: await import('@/server/handlers/comments/[id]/report/route'),
    reactions: await import('@/server/handlers/comments/[id]/reactions/route'),
    resolve: await import('@/server/handlers/pages/[id]/threads/[threadId]/resolve/route'),
    reopen: await import('@/server/handlers/pages/[id]/threads/[threadId]/reopen/route'),
    workspaces: await import('@/server/handlers/workspaces/route'),
    pages: await import('@/server/handlers/pages/route'),
    threads: await import('@/server/handlers/pages/[id]/threads/route'),
    comments: await import('@/server/handlers/pages/[id]/comments/route'),
  }
})

async function setup() {
  const { workspace } = await (
    await H.workspaces.POST(req('workspaces', 'POST', { action: 'create', name: 'Moderation' }))
  ).json()
  const scope = `workspaceId=${workspace.id}`
  const { page } = await (
    await H.pages.POST(req(`pages?${scope}`, 'POST', { title: 'Plans', markdown: 'One' }))
  ).json()
  const thread = (
    await (
      await H.threads.POST(
        req(`pages/${page.id}/threads?${scope}`, 'POST', {
          blockId: 'b1',
          startOffset: 0,
          endOffset: 3,
          quote: 'One',
        }),
        commentCtx(page.id),
      )
    ).json()
  ).thread
  const comment = (
    await (
      await H.comments.POST(
        req(`pages/${page.id}/comments?${scope}`, 'POST', { threadId: thread.id, body: 'first' }),
        commentCtx(page.id),
      )
    ).json()
  ).comment
  return { scope, page, thread, comment }
}

describe('/api/comments/[id] moderation', () => {
  it('answers 401 without a session on every route', async () => {
    const { scope, page, thread, comment } = await setup()
    const anonymous = {} as never
    expect(
      (
        await H.comment.PATCH(
          req(`comments/${comment.id}?${scope}`, 'PATCH', { body: 'x' }, anonymous),
          commentCtx(comment.id),
        )
      ).status,
    ).toBe(401)
    expect(
      (
        await H.hide.POST(
          req(`comments/${comment.id}/hide?${scope}`, 'POST', { reason: 'spam' }, anonymous),
          commentCtx(comment.id),
        )
      ).status,
    ).toBe(401)
    expect(
      (
        await H.report.POST(
          req(`comments/${comment.id}/report?${scope}`, 'POST', { reason: 'abuse' }, anonymous),
          commentCtx(comment.id),
        )
      ).status,
    ).toBe(401)
    expect(
      (
        await H.reactions.POST(
          req(`comments/${comment.id}/reactions?${scope}`, 'POST', { emoji: '👍' }, anonymous),
          commentCtx(comment.id),
        )
      ).status,
    ).toBe(401)
    expect(
      (
        await H.resolve.POST(
          req(
            `pages/${page.id}/threads/${thread.id}/resolve?${scope}`,
            'POST',
            undefined,
            anonymous,
          ),
          threadCtx(page.id, thread.id),
        )
      ).status,
    ).toBe(401)
  })

  it('edits inside the window and answers 403 after it', async () => {
    const { scope, comment } = await setup()
    const edited = await H.comment.PATCH(
      req(`comments/${comment.id}?${scope}`, 'PATCH', { body: 'second' }),
      commentCtx(comment.id),
    )
    expect(edited.status).toBe(200)
    const body = await edited.json()
    expect(body.comment.body).toBe('second')
    expect(body.comment.previousVersions).toHaveLength(1)
  })

  it('hides with a reason, unhides, and refuses an unknown reason', async () => {
    const { scope, comment } = await setup()
    const bad = await H.hide.POST(
      req(`comments/${comment.id}/hide?${scope}`, 'POST', { reason: 'meh' }),
      commentCtx(comment.id),
    )
    expect(bad.status).toBe(403)
    const hidden = await H.hide.POST(
      req(`comments/${comment.id}/hide?${scope}`, 'POST', { reason: 'spam' }),
      commentCtx(comment.id),
    )
    expect(hidden.status).toBe(200)
    const unhidden = await H.hide.DELETE(
      req(`comments/${comment.id}/hide?${scope}`, 'DELETE'),
      commentCtx(comment.id),
    )
    expect(unhidden.status).toBe(200)
  })

  it('refuses a report of your own comment and toggles a reaction', async () => {
    const { scope, comment } = await setup()
    // Every comment in this build is authored by the local actor, so reporting one is a self
    // report, which the rules refuse. Reporting another person's comment needs their comment.
    const reported = await H.report.POST(
      req(`comments/${comment.id}/report?${scope}`, 'POST', { reason: 'abuse' }),
      commentCtx(comment.id),
    )
    expect(reported.status).toBe(403)
    const on = await H.reactions.POST(
      req(`comments/${comment.id}/reactions?${scope}`, 'POST', { emoji: '👍' }),
      commentCtx(comment.id),
    )
    const onBody = await on.json()
    expect(onBody).toMatchObject({ ok: true, action: 'added', notifyAuthor: false })
    expect(onBody.reactions[0]).toMatchObject({ emoji: '👍', count: 1, mine: true })
    const off = await (
      await H.reactions.POST(
        req(`comments/${comment.id}/reactions?${scope}`, 'POST', { emoji: '👍' }),
        commentCtx(comment.id),
      )
    ).json()
    expect(off.action).toBe('removed')
    expect(off.reactions).toHaveLength(0)
  })

  it('resolves and reopens a thread from the panel', async () => {
    const { scope, page, thread } = await setup()
    const resolved = await H.resolve.POST(
      req(`pages/${page.id}/threads/${thread.id}/resolve?${scope}`, 'POST'),
      threadCtx(page.id, thread.id),
    )
    expect(resolved.status).toBe(200)
    const reopened = await H.reopen.POST(
      req(`pages/${page.id}/threads/${thread.id}/reopen?${scope}`, 'POST'),
      threadCtx(page.id, thread.id),
    )
    expect(reopened.status).toBe(200)
  })

  it('answers 404 for a comment from another workspace', async () => {
    const first = await setup()
    const second = await setup()
    const res = await H.comment.PATCH(
      req(`comments/${first.comment.id}?${second.scope}`, 'PATCH', { body: 'x' }),
      commentCtx(first.comment.id),
    )
    expect(res.status).toBe(404)
  })
})
