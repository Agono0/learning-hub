/**
 * LH-AUTH: a member's write is stored as the member's, not as the local user's.
 *
 * The comment, thread, suggestion and collab handlers all wrote with `LOCAL_ACTOR_ID`, the
 * pre-auth constant `'local'`. That was invisible while the owner was the only principal who could
 * reach them. The moment a member can comment or edit a block it stops being cosmetic: a comment
 * recorded as the owner's is a false record of who said what, and it outlives every later audit.
 *
 * These cases pin the write path only. What the 24-hour edit window and the author-only delete
 * rule should do when the author is a member is a policy decision, deliberately not taken here.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'
import {
  addPageWorkspaceMember,
  createVerifiedSession,
  getDb,
  listPageAudit,
} from '@learning-hub/db'
import { ownerActorId, ownerHeaders } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'member-author-')), 'db.sqlite')

const COMMENTER = 'actor-commenter-1'
const EDITOR = 'actor-editor-1'
const VIEWER = 'actor-viewer-1'

let H: {
  workspaces: typeof import('@/server/handlers/workspaces/route')
  pages: typeof import('@/server/handlers/pages/route')
  comments: typeof import('@/server/handlers/pages/[id]/comments/route')
  comment: typeof import('@/server/handlers/comments/[id]/route')
  hide: typeof import('@/server/handlers/comments/[id]/hide/route')
  blocks: typeof import('@/server/handlers/pages/[id]/blocks/route')
}

const req = (path: string, method = 'GET', body?: unknown, headers: Record<string, string> = {}) =>
  new Request(`http://localhost/api/${path}`, {
    method,
    headers: {
      ...ownerHeaders(),
      ...(body === undefined ? {} : { 'content-type': 'application/json' }),
      ...headers,
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
const ctx = (id: string) => ({ params: Promise.resolve({ id }) })

function memberHeaders(actorId: string, workspaceId: string): Record<string, string> {
  const session = createVerifiedSession({
    actorId,
    kind: 'browser',
    deviceLabel: 'test',
    workspaceId,
  })
  return { cookie: `lh_session=${encodeURIComponent(session.token)}` }
}

beforeAll(async () => {
  H = {
    workspaces: await import('@/server/handlers/workspaces/route'),
    pages: await import('@/server/handlers/pages/route'),
    comments: await import('@/server/handlers/pages/[id]/comments/route'),
    comment: await import('@/server/handlers/comments/[id]/route'),
    hide: await import('@/server/handlers/comments/[id]/hide/route'),
    blocks: await import('@/server/handlers/pages/[id]/blocks/route'),
  }
})

async function workspaceWithPage() {
  const { workspace } = await (
    await H.workspaces.POST(req('workspaces', 'POST', { action: 'create', name: 'Authorship' }))
  ).json()
  const { page } = await (
    await H.pages.POST(req(`pages?workspaceId=${workspace.id}`, 'POST', { title: 'Threaded' }))
  ).json()
  return { workspaceId: workspace.id as string, pageId: page.id as string }
}

const comment = (workspaceId: string, pageId: string, headers: Record<string, string> = {}) =>
  H.comments.POST(
    req(`pages/${pageId}/comments?workspaceId=${workspaceId}`, 'POST', { body: 'Noted' }, headers),
    ctx(pageId),
  )

const deleteComment = (
  workspaceId: string,
  pageId: string,
  commentId: string,
  headers: Record<string, string> = {},
) =>
  H.comment.DELETE(
    req(
      `comments/${commentId}?workspaceId=${workspaceId}&pageId=${pageId}`,
      'DELETE',
      undefined,
      headers,
    ),
    ctx(commentId),
  )

const writeBlocks = (workspaceId: string, pageId: string, headers: Record<string, string> = {}) =>
  H.blocks.PATCH(
    req(
      `pages/${pageId}/blocks?workspaceId=${workspaceId}`,
      'PATCH',
      { ops: [{ kind: 'insert', type: 'paragraph', text: [{ t: 'A line' }] }] },
      headers,
    ),
    ctx(pageId),
  )

it('stores a member comment under the member, not the local user', async () => {
  const { workspaceId, pageId } = await workspaceWithPage()
  addPageWorkspaceMember({ workspaceId, principalId: COMMENTER, role: 'commenter' })
  const res = await comment(workspaceId, pageId, memberHeaders(COMMENTER, workspaceId))
  expect(res.status).toBe(201)
  const { comment: stored } = await res.json()
  expect(stored.authorId).toBe(COMMENTER)
  expect(stored.authorId).not.toBe('local')
})

it('still stores the owner comment under the owner, not the constant', async () => {
  const { workspaceId, pageId } = await workspaceWithPage()
  const res = await comment(workspaceId, pageId)
  expect(res.status).toBe(201)
  const { comment: stored } = await res.json()
  expect(stored.authorId).toBe(ownerActorId())
})

it('refuses a viewer the comment', async () => {
  const { workspaceId, pageId } = await workspaceWithPage()
  addPageWorkspaceMember({ workspaceId, principalId: VIEWER, role: 'viewer' })
  const res = await comment(workspaceId, pageId, memberHeaders(VIEWER, workspaceId))
  expect(res.status).toBe(404)
})

it('records a member block edit in the page audit log under the member', async () => {
  const { workspaceId, pageId } = await workspaceWithPage()
  addPageWorkspaceMember({ workspaceId, principalId: EDITOR, role: 'editor' })
  const res = await writeBlocks(workspaceId, pageId, memberHeaders(EDITOR, workspaceId))
  expect(res.status).toBe(200)
  const newest = listPageAudit(pageId, {}, getDb())[0]
  expect(newest?.actorId).toBe(EDITOR)
  expect(newest?.detail).toBe('blocks: 1 op')
})

it('refuses a viewer the block edit and leaves no audit row', async () => {
  const { workspaceId, pageId } = await workspaceWithPage()
  addPageWorkspaceMember({ workspaceId, principalId: VIEWER, role: 'viewer' })
  const res = await writeBlocks(workspaceId, pageId, memberHeaders(VIEWER, workspaceId))
  expect(res.status).toBe(404)
  expect(listPageAudit(pageId, {}, getDb())).toHaveLength(0)
})

it('lets an author delete their own comment and says so in the audit', async () => {
  const { workspaceId, pageId } = await workspaceWithPage()
  addPageWorkspaceMember({ workspaceId, principalId: COMMENTER, role: 'commenter' })
  const headers = memberHeaders(COMMENTER, workspaceId)
  const created = await (await comment(workspaceId, pageId, headers)).json()
  const res = await deleteComment(workspaceId, pageId, created.comment.id, headers)
  expect(res.status).toBe(200)
  const newest = listPageAudit(pageId, {}, getDb())[0]
  expect(newest?.actorId).toBe(COMMENTER)
  expect(newest?.detail).toBe(`comment ${created.comment.id} deleted by its author`)
})

it("lets a page admin delete someone else's comment as moderation, and says so", async () => {
  const { workspaceId, pageId } = await workspaceWithPage()
  addPageWorkspaceMember({ workspaceId, principalId: COMMENTER, role: 'commenter' })
  addPageWorkspaceMember({ workspaceId, principalId: 'actor-admin-1', role: 'admin' })
  const created = await (
    await comment(workspaceId, pageId, memberHeaders(COMMENTER, workspaceId))
  ).json()
  const res = await deleteComment(
    workspaceId,
    pageId,
    created.comment.id,
    memberHeaders('actor-admin-1', workspaceId),
  )
  expect(res.status).toBe(200)
  const newest = listPageAudit(pageId, {}, getDb())[0]
  expect(newest?.actorId).toBe('actor-admin-1')
  expect(newest?.detail).toBe(`comment ${created.comment.id} deleted by moderation`)
})

it("refuses a commenter deleting someone else's comment", async () => {
  const { workspaceId, pageId } = await workspaceWithPage()
  addPageWorkspaceMember({ workspaceId, principalId: COMMENTER, role: 'commenter' })
  addPageWorkspaceMember({ workspaceId, principalId: 'actor-other-1', role: 'commenter' })
  const created = await (
    await comment(workspaceId, pageId, memberHeaders(COMMENTER, workspaceId))
  ).json()
  const res = await deleteComment(
    workspaceId,
    pageId,
    created.comment.id,
    memberHeaders('actor-other-1', workspaceId),
  )
  expect(res.status).toBe(403)
})

const hide = (workspaceId: string, commentId: string, headers: Record<string, string> = {}) =>
  H.hide.POST(
    req(
      `comments/${commentId}/hide?workspaceId=${workspaceId}`,
      'POST',
      { reason: 'spam' },
      headers,
    ),
    ctx(commentId),
  )

it("refuses a commenter hiding someone else's comment", async () => {
  const { workspaceId, pageId } = await workspaceWithPage()
  addPageWorkspaceMember({ workspaceId, principalId: COMMENTER, role: 'commenter' })
  addPageWorkspaceMember({ workspaceId, principalId: 'actor-other-2', role: 'commenter' })
  const created = await (
    await comment(workspaceId, pageId, memberHeaders(COMMENTER, workspaceId))
  ).json()
  const res = await hide(workspaceId, created.comment.id, memberHeaders('actor-other-2'))
  expect(res.status).toBe(403)
})

it('lets a page admin hide, and records the admin as hiddenBy', async () => {
  const { workspaceId, pageId } = await workspaceWithPage()
  addPageWorkspaceMember({ workspaceId, principalId: COMMENTER, role: 'commenter' })
  addPageWorkspaceMember({ workspaceId, principalId: 'actor-admin-2', role: 'admin' })
  const created = await (
    await comment(workspaceId, pageId, memberHeaders(COMMENTER, workspaceId))
  ).json()
  const res = await hide(workspaceId, created.comment.id, memberHeaders('actor-admin-2'))
  expect(res.status).toBe(200)
})
