/**
 * POST /api/admin/members/remove (spec 11 PRM-103, PRM-104). This is the one removal route:
 * the members panel calls it, it is in the hub registry, and it ends the removed member's sessions.
 * It replaced a second route, DELETE /api/workspace/members/[id], that no client called and that
 * did not revoke sessions.
 *
 * What this route must never get wrong: it answers 401 without a principal, it
 * refuses a workspace the caller cannot manage instead of writing across tenants,
 * it refuses a removal with no reassignment target (PRM-103 rule 1), and the owner
 * is never removable (PRM-104 rule 6).
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'membersapi-')), 'db.sqlite')

let H: { remove: typeof import('@/server/handlers/admin/members/remove/route') }
let dbm: typeof import('@learning-hub/db')
let owner: TestOwner
let home: { id: string; ownerId: string }

const del = (body: Record<string, unknown>) =>
  owner.request('/api/admin/members/remove', {
    method: 'POST',
    json: { actorId: home.ownerId, memberId: 'm-1', ...body },
  })

beforeAll(async () => {
  dbm = await import('@learning-hub/db')
  H = { remove: await import('@/server/handlers/admin/members/remove/route') }
  owner = await makeTestOwner()
  // The capability gate resolves the caller by member row id, so the session's actor
  // needs one owner member row to act through; every test then works in this home
  // workspace and adds the member it removes.
  home = workspace('Removal home')
  dbm
    .getDb()
    .insert(dbm.workspaceMembers)
    .values({
      // A member row id, not the account id: `createWorkspace` mints one for the owner row, and
      // migration 431 backfills `actor_id` on owner rows only. Seeding `id` with the account id
      // made this the one shape in which a route that handed the claim check an ACCOUNT id found a
      // row, so the fixture hid the defect instead of covering it.
      id: 'm-owner-home',
      // The actor link is what `assertMemberClaim` reads: it resolves the caller's row by id and
      // then requires the row's `actor_id` to be the session's actor.
      actorId: owner.actorId,
      workspaceId: home.id,
      email: 'actor@studio.com',
      displayName: 'Actor',
      role: 'owner',
      state: 'active',
      joinedAt: '2026-02-01T09:00:00.000Z',
    })
    .run()
})

function workspace(name: string) {
  const created = dbm.createWorkspace(
    {
      name,
      slug: `ws-${Math.random().toString(36).slice(2, 10)}`,
      creatorId: owner.actorId,
      creatorEmail: 'owner@studio.com',
      creatorLanguage: 'en',
    },
    { db: dbm.getDb(), now: '2026-02-01T09:00:00.000Z' },
  )
  const ownerRow = dbm
    .getDb()
    .select()
    .from(dbm.workspaceMembers)
    .all()
    .find(
      (m: { workspaceId: string; role: string }) =>
        m.workspaceId === created.workspaceId && m.role === 'owner',
    )!
  return { id: created.workspaceId, ownerId: ownerRow.id }
}

function addMember(workspaceId: string, role: string, actorId?: string) {
  const id = `m-${Math.random().toString(36).slice(2, 10)}`
  dbm
    .getDb()
    .insert(dbm.workspaceMembers)
    .values({
      id,
      workspaceId,
      email: `${id}@studio.com`,
      displayName: id,
      role,
      state: 'active',
      joinedAt: '2026-02-01T09:00:00.000Z',
      ...(actorId ? { actorId } : {}),
    })
    .run()
  return { id }
}

it('answers 401 without a principal', async () => {
  const res = await H.remove.POST(
    new Request('http://localhost/api/admin/members/remove', {
      method: 'POST',
      headers: { 'sec-fetch-site': 'same-origin', 'content-type': 'application/json' },
      body: JSON.stringify({
        workspaceId: 'ws-1',
        actorId: 'x',
        memberId: 'm-1',
        branch: 'archive',
        reassignTo: 'someone',
      }),
    }),
  )
  expect(res.status).toBe(401)
})

it('refuses a workspace the caller cannot manage', async () => {
  const member = addMember(home.id, 'editor')
  const res = await H.remove.POST(
    del({
      memberId: member.id,
      workspaceId: 'ws-not-mine',
      branch: 'archive',
      reassignTo: member.id,
    }),
  )
  // 403, not 400: the member id belongs to another workspace, so `assertMemberClaim` finds no row
  // carrying it there and refuses the claim itself (actor_mismatch) before the removal is read. An
  // id the caller cannot act as is a refusal, not a bad request; the assertion below proves the
  // refusal happened before any write.
  expect(res.status).toBe(403)
  const stillThere = dbm
    .getDb()
    .select()
    .from(dbm.workspaceMembers)
    .all()
    .find((m: { id: string }) => m.id === member.id)!
  expect(stillThere.removedAt).toBeNull()
})

function ownPage(workspaceId: string, ownerPrincipalId: string) {
  if (
    !dbm
      .getDb()
      .select()
      .from(dbm.pageWorkspaces)
      .all()
      .some((w: { id: string }) => w.id === workspaceId)
  )
    dbm
      .getDb()
      .insert(dbm.pageWorkspaces)
      .values({ id: workspaceId, name: 'Studio', createdAt: 1 })
      .run()
  dbm
    .getDb()
    .insert(dbm.workspacePages)
    .values({
      id: `page-${Math.random().toString(36).slice(2, 10)}`,
      workspaceId,
      parentId: null,
      kind: 'doc',
      title: 'Handbook',
      icon: null,
      cover: null,
      properties: {},
      position: 'a',
      locked: false,
      ownerPrincipalId,
      createdAt: 1,
      updatedAt: 1,
      deletedAt: null,
      deletedRootId: null,
    })
    .run()
}

it('refuses a removal that leaves content with no reassignment target (PRM-103 rule 1)', async () => {
  const member = addMember(home.id, 'editor')
  ownPage(home.id, member.id)
  const res = await H.remove.POST(
    del({ memberId: member.id, workspaceId: home.id, branch: 'archive' }),
  )
  expect(res.status).toBe(400)
  const row = dbm
    .getDb()
    .select()
    .from(dbm.workspaceMembers)
    .all()
    .find((m: { id: string }) => m.id === member.id)!
  expect(row.removedAt).toBeNull()
})

it('moves the removed member’s pages to the named principal on any branch', async () => {
  const member = addMember(home.id, 'editor')
  ownPage(home.id, member.id)
  const res = await H.remove.POST(
    del({ memberId: member.id, workspaceId: home.id, branch: 'archive', reassignTo: home.ownerId }),
  )
  const body = await res.json()
  expect(res.status).toBe(200)
  expect(body.reassigned.pages).toBe(1)
  expect(typeof body.sessionsRevoked).toBe('number')
})

it('refuses reassigning content to the member being removed', async () => {
  const member = addMember(home.id, 'editor')
  const res = await H.remove.POST(
    del({ memberId: member.id, workspaceId: home.id, branch: 'archive', reassignTo: member.id }),
  )
  expect(res.status).toBe(400)
})

it('removes an editor and reports what moved', async () => {
  const member = addMember(home.id, 'editor')
  const res = await H.remove.POST(
    del({
      memberId: member.id,
      workspaceId: home.id,
      branch: 'transfer',
      reassignTo: home.ownerId,
    }),
  )
  const body = await res.json()
  expect(body.error ?? '').toBe('')
  expect(res.status).toBe(200)
  expect(body.reassigned.pages).toBe(0)
  const after = dbm
    .getDb()
    .select()
    .from(dbm.workspaceMembers)
    .all()
    .find((m: { id: string }) => m.id === member.id)!
  expect(after.removedAt).not.toBeNull()
})

it('never removes the owner', async () => {
  const second = addMember(home.id, 'admin')
  const res = await H.remove.POST(
    del({
      memberId: home.ownerId,
      workspaceId: home.id,
      branch: 'transfer',
      reassignTo: second.id,
    }),
  )
  expect(res.status).toBe(400)
})

it('ends the removed member’s sessions and reports how many it ended', async () => {
  // The removed member's account id, which is what sessions are keyed by. The route used to pass
  // the member ROW id to the pass that ends sessions, so it ended none and reported 0 (#8312).
  const actorId = `actor-${Math.random().toString(36).slice(2, 10)}`
  const member = addMember(home.id, 'editor', actorId)
  const at = '2026-02-02T09:00:00.000Z'
  for (const [id, workspaceId] of [
    ['s-in-workspace', home.id],
    ['s-no-workspace', null],
    ['s-other-workspace', 'ws-somewhere-else'],
  ] as const) {
    dbm
      .getDb()
      .insert(dbm.userSessions)
      .values({
        id,
        actorId,
        kind: 'browser',
        deviceLabel: 'Chrome on Windows',
        createdAt: at,
        lastSeenAt: at,
        absoluteExpiresAt: '2026-03-02T09:00:00.000Z',
        workspaceId,
      })
      .run()
  }
  const res = await H.remove.POST(
    del({ memberId: member.id, workspaceId: home.id, branch: 'archive', reassignTo: home.ownerId }),
  )
  const body = await res.json()
  expect(res.status).toBe(200)
  // Two: the session started in this workspace and the one that names none, because such a session
  // can still act here (PRM-355 rule 2). The one bound to another workspace stays (rule 3).
  expect(body.sessionsRevoked).toBe(2)
  const rows = dbm.getDb().select().from(dbm.userSessions).all()
  const byId = (id: string) =>
    rows.find((row: { id: string }) => row.id === id) as { revokedAt: string | null }
  expect(byId('s-in-workspace').revokedAt).toBeTruthy()
  expect(byId('s-no-workspace').revokedAt).toBeTruthy()
  expect(byId('s-other-workspace').revokedAt).toBeNull()
})
