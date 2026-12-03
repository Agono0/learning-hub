/**
 * An issued member session works, and stops working when the seat goes (spec 11 PRM-002 rule 5,
 * PRM-007).
 *
 * The issuer and the seat check are tested apart in `packages/db/tests/member-sessions.test.ts`.
 * This suite is the two of them through a real route: the session that `issueMemberSession` returns
 * reads a page the seat allows, and the same session - same cookie, no new sign-in - is refused the
 * moment the membership row is removed, even before any revocation has to be relied on.
 */
import { ownerHeaders } from './helpers/principal'
import {
  addPageWorkspaceMember,
  getDb,
  issueMemberSession,
  pageWorkspaceMembers,
  removePageWorkspaceMember,
} from '@learning-hub/db'
import { eq } from 'drizzle-orm'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'issued-session-')), 'db.sqlite')

const MEMBER = 'actor-issued-1'

let H: {
  workspaces: typeof import('@/server/handlers/workspaces/route')
  pages: typeof import('@/server/handlers/pages/route')
  page: typeof import('@/server/handlers/pages/[id]/route')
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

beforeAll(async () => {
  H = {
    workspaces: await import('@/server/handlers/workspaces/route'),
    pages: await import('@/server/handlers/pages/route'),
    page: await import('@/server/handlers/pages/[id]/route'),
  }
})

async function workspaceWithPage() {
  const { workspace } = await (
    await H.workspaces.POST(req('workspaces', 'POST', { action: 'create', name: 'Issued' }))
  ).json()
  const created = await (
    await H.pages.POST(req(`pages?workspaceId=${workspace.id}`, 'POST', { title: 'Shared' }))
  ).json()
  return { workspaceId: workspace.id as string, pageId: created.page.id as string }
}

const read = (workspaceId: string, pageId: string, headers: Record<string, string>) =>
  H.page.GET(
    req(`pages/${pageId}?workspaceId=${workspaceId}`, 'GET', undefined, headers),
    ctx(pageId),
  )

const cookie = (token: string) => ({ cookie: `lh_session=${encodeURIComponent(token)}` })

it('a session issued to a member reads a page their seat allows', async () => {
  const { workspaceId, pageId } = await workspaceWithPage()
  addPageWorkspaceMember({ workspaceId, principalId: MEMBER, role: 'viewer' })
  const issued = issueMemberSession({ workspaceId, principalId: MEMBER })
  expect(issued.actorId).toBe(MEMBER)
  expect((await read(workspaceId, pageId, cookie(issued.token))).status).toBe(200)
})

it('the same session is refused as soon as the seat is removed', async () => {
  const { workspaceId, pageId } = await workspaceWithPage()
  addPageWorkspaceMember({ workspaceId, principalId: MEMBER, role: 'viewer' })
  const issued = issueMemberSession({ workspaceId, principalId: MEMBER })
  expect((await read(workspaceId, pageId, cookie(issued.token))).status).toBe(200)
  removePageWorkspaceMember({ workspaceId, principalId: MEMBER })
  // Removal revokes the sessions, so the cookie is not a session any more: unauthenticated, not a
  // seat refusal. That is the first of the two locks; the next test shows the second on its own.
  expect((await read(workspaceId, pageId, cookie(issued.token))).status).toBe(401)
})

it('a live session is refused by the seat check alone, with its row still present', async () => {
  const { workspaceId, pageId } = await workspaceWithPage()
  addPageWorkspaceMember({ workspaceId, principalId: MEMBER, role: 'viewer' })
  const issued = issueMemberSession({ workspaceId, principalId: MEMBER })
  expect((await read(workspaceId, pageId, cookie(issued.token))).status).toBe(200)
  // Delete the seat behind the session's back, without going through the removal path that would
  // also revoke. The session row is live and unrevoked; only the seat is gone.
  getDb()
    .delete(pageWorkspaceMembers)
    .where(eq(pageWorkspaceMembers.workspaceId, workspaceId))
    .run()
  const after = await read(workspaceId, pageId, cookie(issued.token))
  expect(after.status).toBe(403)
  expect((await after.json()).code).toBe('wrong_workspace')
})

it('a session issued for one workspace reaches no page where the actor holds no seat', async () => {
  const mine = await workspaceWithPage()
  const other = await workspaceWithPage()
  addPageWorkspaceMember({ workspaceId: mine.workspaceId, principalId: MEMBER, role: 'viewer' })
  const issued = issueMemberSession({ workspaceId: mine.workspaceId, principalId: MEMBER })
  expect((await read(mine.workspaceId, mine.pageId, cookie(issued.token))).status).toBe(200)
  // The binding does not gate reach - the seat check does. With no seat in the other workspace the
  // session is refused there, and the session row still records the workspace it was issued for.
  expect(issued.workspaceId).toBe(mine.workspaceId)
  expect((await read(other.workspaceId, other.pageId, cookie(issued.token))).status).toBe(403)
})

it('does not accept an invite, or mint a session, without a signed-in account', async () => {
  const accept = await import('@/server/handlers/invites/accept/route')
  const res = await accept.POST(
    new Request('http://localhost/api/invites/accept', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ token: 'not-a-real-token-123', signedInEmail: null, acceptedBy: 'x' }),
    }),
  )
  expect([401, 403]).toContain(res.status)
  expect(res.headers.get('set-cookie')).toBeNull()
})
