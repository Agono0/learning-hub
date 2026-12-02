/**
 * The access route (spec 11 PRM-102): the caller's role, the workspace scope and the page scope,
 * the revision that makes a remembered answer unusable, and the minute it lives at most.
 *
 * The suite drives the real handler with a real owner session (`ownerHeaders`), so the principal
 * that decides the answer is the one the session proves, never a query parameter.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { ownerActorId, ownerInit } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-me-access-')), 't.db')

const url = (p: string) => `http://localhost${p}`
const get = (p: string) => new Request(url(p), ownerInit())

type H = typeof import('@/server/handlers/me/access/route')
type RoleRoute = typeof import('@/server/handlers/admin/members/role/route')
type Db = typeof import('@learning-hub/db')

let H: H
let Role: RoleRoute
let db: Db
let workspaceId: string
let otherWorkspaceId: string
let pageId: string

beforeAll(async () => {
  H = await import('@/server/handlers/me/access/route')
  Role = await import('@/server/handlers/admin/members/role/route')
  db = await import('@learning-hub/db')
  const creatorId = ownerActorId()
  const first = db.createWorkspace({
    creatorId,
    creatorEmail: 'owner@example.test',
    creatorLanguage: 'en',
    name: 'Access test',
    slug: 'access-test',
  })
  workspaceId = first.workspaceId
  const second = db.createWorkspace({
    creatorId: 'someone-else',
    creatorEmail: 'other@example.test',
    creatorLanguage: 'en',
    name: 'Someone else',
    slug: 'someone-else',
  })
  otherWorkspaceId = second.workspaceId
  // A page lives in its own workspace (page_workspaces), so the page scope is asked from inside the
  // tenant workspace the person is working in, with the page named separately.
  const pageWorkspace = db.createPageWorkspace('Access pages')
  const page = db.createStoredPage({ workspaceId: pageWorkspace.id, title: 'Access page' })
  pageId = page.id
})

describe('who is asking', () => {
  it('refuses a request with no session', async () => {
    const res = await H.GET(new Request(url(`/api/me/access?workspaceId=${workspaceId}`)))
    expect(res.status).toBe(401)
  })

  it('refuses a request that names no workspace', async () => {
    const res = await H.GET(get('/api/me/access'))
    expect(res.status).toBe(400)
    const pageOnly = await H.GET(get(`/api/me/access?pageId=${pageId}`))
    expect(pageOnly.status).toBe(400)
  })
})

describe('the workspace scope', () => {
  it('answers the role the member row holds, with the revision it was read at', async () => {
    const res = await H.GET(get(`/api/me/access?workspaceId=${workspaceId}`))
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body).toMatchObject({
      scope: 'workspace',
      workspaceId,
      pageId: null,
      role: 'owner',
      level: null,
      source: 'read',
    })
    expect(body.revision).toBeGreaterThanOrEqual(0)
    expect(body.cachedUntil).toBeGreaterThan(Date.now() - 1)
  })

  it('serves the second read from the cache inside the minute', async () => {
    const first = await (await H.GET(get(`/api/me/access?workspaceId=${workspaceId}`))).json()
    const second = await (await H.GET(get(`/api/me/access?workspaceId=${workspaceId}`))).json()
    expect(second.source).toBe('cache')
    expect(second.role).toBe(first.role)
    expect(second.cachedUntil).toBe(first.cachedUntil)
  })

  it('refuses a workspace the caller has no seat in, which includes one that does not exist', async () => {
    const res = await H.GET(get('/api/me/access?workspaceId=no-such-workspace'))
    expect(res.status).toBe(403)
  })

  it('seats the install owner in a workspace whose member rows are someone else', async () => {
    const res = await H.GET(get(`/api/me/access?workspaceId=${otherWorkspaceId}`))
    expect(res.status).toBe(200)
    expect((await res.json()).role).toBe('owner')
  })
})

describe('the revision (PRM-102 rule 2)', () => {
  it('drops the remembered answer when a role write moves the revision', async () => {
    const before = await (await H.GET(get(`/api/me/access?workspaceId=${workspaceId}`))).json()
    const cached = await (await H.GET(get(`/api/me/access?workspaceId=${workspaceId}`))).json()
    expect(cached.source).toBe('cache')

    // A role write anywhere in the workspace: here the owner invites a teammate and the invite is
    // accepted, which inserts a member row in the same transaction as the revision bump.
    const ownerMember = db.memberRowForActor(workspaceId, ownerActorId())
    expect(ownerMember).toBeTruthy()
    const invite = db.createInvite({
      workspaceId,
      actorId: ownerMember!.id,
      email: 'teammate@example.test',
      role: 'viewer',
    })
    const joined = db.acceptInvite({
      token: invite.token,
      signedInEmail: 'teammate@example.test',
      acceptedBy: 'teammate@example.test',
    })
    expect(joined.memberId).toBeTruthy()

    const after = await (await H.GET(get(`/api/me/access?workspaceId=${workspaceId}`))).json()
    expect(after.source).toBe('read')
    expect(after.revision).toBeGreaterThan(before.revision)
  })
})

describe('the page scope', () => {
  it('answers the level the role gives for the page', async () => {
    const res = await H.GET(get(`/api/me/access?workspaceId=${workspaceId}&pageId=${pageId}`))
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body).toMatchObject({
      scope: 'page',
      workspaceId,
      pageId,
      role: 'owner',
      level: 'full',
      source: 'read',
    })
  })

  it('keys a page separately from the workspace, so one does not answer for the other', async () => {
    const page = await (
      await H.GET(get(`/api/me/access?workspaceId=${workspaceId}&pageId=${pageId}`))
    ).json()
    const workspace = await (await H.GET(get(`/api/me/access?workspaceId=${workspaceId}`))).json()
    expect(page.scope).toBe('page')
    expect(workspace.scope).toBe('workspace')
    expect(workspace.level).toBeNull()
  })

  it('answers not found for a page that does not exist', async () => {
    const res = await H.GET(get(`/api/me/access?workspaceId=${workspaceId}&pageId=no-such-page`))
    expect(res.status).toBe(404)
  })

  it('answers the same page level from the cache on the next read', async () => {
    const first = await (
      await H.GET(get(`/api/me/access?workspaceId=${workspaceId}&pageId=${pageId}`))
    ).json()
    const second = await (
      await H.GET(get(`/api/me/access?workspaceId=${workspaceId}&pageId=${pageId}`))
    ).json()
    expect(second.source).toBe('cache')
    expect(second.level).toBe(first.level)
  })
})

describe('the event an open tab re-reads on (PRM-102 rule 3)', () => {
  it('publishes workspace.access.changed when a role write goes through the admin route', async () => {
    const ownerMember = db.memberRowForActor(workspaceId, ownerActorId())
    expect(ownerMember).toBeTruthy()
    const invite = db.createInvite({
      workspaceId,
      actorId: ownerMember!.id,
      email: 'event-target@example.test',
      role: 'viewer',
    })
    const joined = db.acceptInvite({
      token: invite.token,
      signedInEmail: 'event-target@example.test',
      acceptedBy: 'event-target@example.test',
    })
    const revisionBefore = db.readWorkspaceAccessRevision(workspaceId)!

    const res = await Role.POST(
      new Request(url('/api/admin/members/role'), {
        ...ownerInit({
          method: 'POST',
          headers: { 'content-type': 'application/json' },
        }),
        body: JSON.stringify({
          workspaceId,
          actorId: ownerMember!.id,
          memberId: joined.memberId,
          newRole: 'editor',
        }),
      }),
    )
    expect(res.status).toBe(200)

    // The event carries no role of its own: it names the member, what happened, and the revision.
    const event = db
      .getDb()
      .select()
      .from(db.hubEvents)
      .all()
      .filter((row) => row.workspaceId === workspaceId && row.type === 'workspace.access.changed')
      .at(-1)
    expect(event).toBeTruthy()
    expect(event!.data).toMatchObject({
      memberId: joined.memberId,
      role: 'editor',
      change: 'role',
      revision: revisionBefore + 1,
    })
  })
})
