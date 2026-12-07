/**
 * Deactivate, reactivate and rename resolve the acting member row from the session's actor (#4862).
 *
 * All three passed `principal.actorId` into a repo lookup that matched `workspace_members.id`. The
 * owner's row is created with its own id and a separate `actorId` (`createWorkspace`), so the lookup
 * never matched and every call answered 400 "no member <actorId> in workspace <id>", writing nothing.
 * The routes were dead for every caller, the owner's own session included.
 *
 * The fixture here is the shape a real workspace actually writes: `createWorkspace` makes the owner
 * row, and the first assertion pins that its id is NOT the actor id. The older test for these routes
 * inserted the owner row with `id: owner.actorId`, the one shape a real workspace never has, and that
 * is what hid this.
 *
 * The second member is a direct `workspace_members` insert with a linked actor id: a fixture, not a
 * product path, so the deactivation has a second person to aim at without a mail and token round.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-member-actor-id-')), 'test.db')

const ORIGIN = 'http://localhost'
const SECOND_MEMBER = 'member-fixture-second'

let store: typeof import('@learning-hub/db')
let owner: TestOwner
let deactivate: (req: Request) => Promise<Response>
let reactivate: (req: Request) => Promise<Response>
let identity: (req: Request) => Promise<Response>
let workspaceId: string
let ownerMemberId: string

const memberRow = (id: string) =>
  store
    .getDb()
    .select()
    .from(store.workspaceMembers)
    .all()
    .find((row) => row.id === id)

const workspaceRow = () =>
  store
    .getDb()
    .select()
    .from(store.workspaces)
    .all()
    .find((row) => row.id === workspaceId)

beforeAll(async () => {
  store = await import('@learning-hub/db')
  owner = await makeTestOwner({ origin: ORIGIN })
  workspaceId = store.createWorkspace({
    name: 'Actor id',
    creatorId: owner.actorId,
    creatorEmail: 'owner@example.test',
    creatorLanguage: 'en',
  }).workspaceId
  ownerMemberId = store
    .getDb()
    .select()
    .from(store.workspaceMembers)
    .all()
    .find((row) => row.workspaceId === workspaceId)!.id
  store
    .getDb()
    .insert(store.workspaceMembers)
    .values({
      id: SECOND_MEMBER,
      workspaceId,
      email: 'second@example.test',
      displayName: 'Second Member',
      role: 'member',
      state: 'active',
      actorId: 'actor-fixture-second',
    })
    .run()
  deactivate = (await import('@/server/handlers/admin/members/deactivate/route')).POST
  reactivate = (await import('@/server/handlers/admin/members/reactivate/route')).POST
  identity = (await import('@/server/handlers/workspaces/identity/route')).PATCH
})

describe('the fixture is the shape a real workspace writes', () => {
  it('gives the owner row its own id, separate from the account actor', () => {
    expect(ownerMemberId).not.toBe(owner.actorId)
    expect(memberRow(ownerMemberId)?.actorId).toBe(owner.actorId)
  })
})

describe('a session acting on a member', () => {
  it('deactivates them, and the row records it', async () => {
    const res = await deactivate(
      owner.request('/api/admin/members/deactivate', {
        method: 'POST',
        json: { workspaceId, memberId: SECOND_MEMBER, reason: 'leave' },
      }),
    )
    expect(res.status).toBe(200)
    const after = memberRow(SECOND_MEMBER)
    expect(after?.state).toBe('suspended')
    expect(after?.deactivatedAt ?? null).not.toBeNull()
  })

  it('reactivates them, and the row is restored', async () => {
    const res = await reactivate(
      owner.request('/api/admin/members/reactivate', {
        method: 'POST',
        json: { workspaceId, memberId: SECOND_MEMBER },
      }),
    )
    expect(res.status).toBe(200)
    const after = memberRow(SECOND_MEMBER)
    expect(after?.state).toBe('active')
    expect(after?.deactivatedAt ?? null).toBeNull()
  })
})

describe('a session renaming the workspace', () => {
  it('changes the name', async () => {
    const res = await identity(
      owner.request('/api/workspaces/identity', {
        method: 'PATCH',
        json: { workspaceId, name: 'Renamed workspace' },
      }),
    )
    expect(res.status).toBe(200)
    expect(workspaceRow()?.name).toBe('Renamed workspace')
  })
})
