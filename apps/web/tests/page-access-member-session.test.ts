/**
 * A second person can finally reach a page (spec 11 PRM-002 rule 5, PRM-004, PRM-006, PRM-007).
 *
 * Until this change a session belonged to the install owner or to nobody, so the grant table, the
 * resolver and the check in `pageScope` could only ever be exercised by the owner - a permission
 * system nobody could see work. Now a member may hold a session, and these are the three cases that
 * were impossible to write before:
 *
 *   1. a member with a grant reads the page;
 *   2. a member with no seat in the page workspace is refused;
 *   3. a deny row naming a member beats the allow their seat gives them.
 *
 * And the safety property that keeps the change from widening anything: a member's session carries
 * no capabilities, and a route that has no seat check of its own still refuses it.
 */
import { ownerActorId, ownerHeaders } from './helpers/principal'
import {
  addPageWorkspaceMember,
  createVerifiedSession,
  getDb,
  pageShareGrants,
  setPageGrant,
} from '@learning-hub/db'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'member-session-')), 'db.sqlite')

const MEMBER = 'actor-member-1'

let H: {
  workspaces: typeof import('@/server/handlers/workspaces/route')
  pages: typeof import('@/server/handlers/pages/route')
  page: typeof import('@/server/handlers/pages/[id]/route')
  adminMembers: typeof import('@/server/handlers/admin/members/route')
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

/** A session for the member, the way the app issues one: a real row and a real token. */
function memberHeaders(workspaceId: string | null, actorId = MEMBER): Record<string, string> {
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
    page: await import('@/server/handlers/pages/[id]/route'),
    adminMembers: await import('@/server/handlers/admin/members/route'),
  }
})

async function workspaceWithPages() {
  const { workspace } = await (
    await H.workspaces.POST(req('workspaces', 'POST', { action: 'create', name: 'Members' }))
  ).json()
  const first = await (
    await H.pages.POST(req(`pages?workspaceId=${workspace.id}`, 'POST', { title: 'Shared' }))
  ).json()
  const second = await (
    await H.pages.POST(req(`pages?workspaceId=${workspace.id}`, 'POST', { title: 'Narrow' }))
  ).json()
  return {
    workspaceId: workspace.id as string,
    shared: first.page.id as string,
    narrow: second.page.id as string,
  }
}

const read = (workspaceId: string, pageId: string, headers: Record<string, string> = {}) =>
  H.page.GET(
    req(`pages/${pageId}?workspaceId=${workspaceId}`, 'GET', undefined, headers),
    ctx(pageId),
  )

it('lets a member with a grant read the page', async () => {
  const { workspaceId, shared } = await workspaceWithPages()
  addPageWorkspaceMember({ workspaceId, principalId: MEMBER, role: 'viewer' })
  setPageGrant({ pageId: shared, principalId: MEMBER, level: 'edit' })
  const res = await read(workspaceId, shared, memberHeaders(workspaceId))
  expect(res.status).toBe(200)
  expect((await res.json()).page.id).toBe(shared)
})

it('lets a member read a page their seat alone gives them', async () => {
  const { workspaceId, shared } = await workspaceWithPages()
  addPageWorkspaceMember({ workspaceId, principalId: MEMBER, role: 'viewer' })
  expect((await read(workspaceId, shared, memberHeaders(workspaceId))).status).toBe(200)
})

it('refuses a member with no seat in the page workspace', async () => {
  const { workspaceId, shared } = await workspaceWithPages()
  const res = await read(workspaceId, shared, memberHeaders(null, 'actor-outsider'))
  expect(res.status).toBe(403)
  expect((await res.json()).code).toBe('wrong_workspace')
})

it('lets a deny row naming a member beat the allow their seat gives them', async () => {
  const { workspaceId, shared, narrow } = await workspaceWithPages()
  addPageWorkspaceMember({ workspaceId, principalId: MEMBER, role: 'editor' })
  setPageGrant({ pageId: narrow, principalId: MEMBER, level: 'view', effect: 'deny' })
  // The seat still lets them read the other page: the deny is about one page, not about them.
  expect((await read(workspaceId, shared, memberHeaders(workspaceId))).status).toBe(200)
  const refused = await read(workspaceId, narrow, memberHeaders(workspaceId))
  expect(refused.status).toBe(404)
  expect(await refused.json()).toEqual({
    error: 'Page is unavailable in this workspace',
    detail: { code: 'not_found' },
  })
})

it('does not widen a member beyond the routes that check a seat for themselves', async () => {
  const { workspaceId } = await workspaceWithPages()
  addPageWorkspaceMember({ workspaceId, principalId: MEMBER, role: 'editor' })
  // The member list has no seat check of its own; it was safe only because nobody but the owner
  // could hold a session, and it keeps refusing a member.
  const res = await H.adminMembers.GET(
    req(`admin/members?workspaceId=${workspaceId}`, 'GET', undefined, memberHeaders(workspaceId)),
  )
  expect(res.status).toBe(403)
  expect((await res.json()).code).toBe('not_owner')
})

it('still lets the owner read, and a deny row naming the owner changes nothing', async () => {
  const { workspaceId, shared } = await workspaceWithPages()
  getDb()
    .insert(pageShareGrants)
    .values({
      pageId: shared,
      principalId: ownerActorId(),
      level: 'view',
      role: 'viewer',
      scope: 'page',
      effect: 'deny',
      principalKind: 'user',
      expiresAt: null,
      createdAt: Date.now(),
    })
    .run()
  expect((await read(workspaceId, shared)).status).toBe(200)
})
