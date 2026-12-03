/**
 * DELETE /api/workspace/members/[id] (spec 11 PRM-103, PRM-104).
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

let H: { remove: typeof import('@/server/handlers/workspace/members/[id]/route') }
let dbm: typeof import('@learning-hub/db')
let owner: TestOwner
let home: { id: string; ownerId: string }

const ctx = (id: string) => ({ params: Promise.resolve({ id }) })
const del = (body: unknown) =>
  owner.request('/api/workspace/members/m-1', { method: 'DELETE', json: body })

beforeAll(async () => {
  dbm = await import('@learning-hub/db')
  H = { remove: await import('@/server/handlers/workspace/members/[id]/route') }
  owner = await makeTestOwner()
  // The capability gate resolves the caller by member row id, so the session's actor
  // needs one owner member row to act through; every test then works in this home
  // workspace and adds the member it removes.
  home = workspace('Removal home')
  dbm
    .getDb()
    .insert(dbm.workspaceMembers)
    .values({
      id: owner.actorId,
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

function addMember(workspaceId: string, role: string) {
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
    })
    .run()
  return { id }
}

it('answers 401 without a principal', async () => {
  const res = await H.remove.DELETE(
    new Request('http://localhost/api/workspace/members/m-1', {
      method: 'DELETE',
      headers: { 'sec-fetch-site': 'same-origin', 'content-type': 'application/json' },
      body: JSON.stringify({ workspaceId: 'ws-1', branch: 'archive', reassignTo: 'someone' }),
    }),
    ctx('m-1'),
  )
  expect(res.status).toBe(401)
})

it('refuses a workspace the caller cannot manage', async () => {
  const member = addMember(home.id, 'editor')
  const res = await H.remove.DELETE(
    del({ workspaceId: 'ws-not-mine', branch: 'archive', reassignTo: member.id }),
    ctx(member.id),
  )
  expect(res.status).toBe(400)
  const stillThere = dbm
    .getDb()
    .select()
    .from(dbm.workspaceMembers)
    .all()
    .find((m: { id: string }) => m.id === member.id)!
  expect(stillThere.removedAt).toBeNull()
})

it('refuses a removal with no reassignment target', async () => {
  const member = addMember(home.id, 'editor')
  const res = await H.remove.DELETE(
    del({ workspaceId: home.id, branch: 'archive' }),
    ctx(member.id),
  )
  expect(res.status).toBe(400)
})

it('refuses reassigning content to the member being removed', async () => {
  const member = addMember(home.id, 'editor')
  const res = await H.remove.DELETE(
    del({ workspaceId: home.id, branch: 'archive', reassignTo: member.id }),
    ctx(member.id),
  )
  expect(res.status).toBe(400)
})

it('removes an editor and reports what moved', async () => {
  const member = addMember(home.id, 'editor')
  const res = await H.remove.DELETE(
    del({ workspaceId: home.id, branch: 'transfer', reassignTo: home.ownerId }),
    ctx(member.id),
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
  const res = await H.remove.DELETE(
    del({ workspaceId: home.id, branch: 'transfer', reassignTo: second.id }),
    ctx(home.ownerId),
  )
  expect(res.status).toBe(400)
})
