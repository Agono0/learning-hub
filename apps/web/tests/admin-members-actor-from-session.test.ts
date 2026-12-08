/**
 * The actor on a member write is the session's, never a body field.
 *
 * `POST /api/admin/members/role` and `POST /api/admin/members/remove` used to require an `actorId`
 * in the body and pass it to `assertMemberClaim`. The only screen that posts to either route,
 * `WorkspacePrincipalsStudio`, sends `workspaceId`, `memberId` and the change - no actor - so every
 * role change and every removal was refused as a malformed body before the handler ran, and the
 * person was told it was a ceiling. Both handlers now take the actor from the principal the way
 * `workspace/principals/suspend` already did.
 *
 * Two instruments, because the question has two halves. Whether the schema accepts an actor is a
 * question about source and stays a source check. Whether the handler acts as the session is a
 * question about behaviour: the case below sends another member's actor id in the body and expects
 * the change to land as the session, which is only possible if the body field is ignored. The claim
 * check names a member ROW (#3244), so the session's account actor is resolved to the caller's own
 * row before it is handed over; a route that read the body instead would resolve the other row and
 * refuse itself with `actor_mismatch`.
 */
import { mkdtempSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve as pathResolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { beforeAll, describe, expect, it } from 'vitest'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-member-actor-')), 'test.db')

const WEB = pathResolve(dirname(fileURLToPath(import.meta.url)), '..')
const read = (rel: string): string => readFileSync(join(WEB, rel), 'utf8')
const ORIGIN = 'http://localhost'

/** The actor id a body would name if it wanted to act as somebody else. It is a real member row. */
const FOREIGN_ACTOR = 'actor-fixture-foreign'
const ROLE_MEMBER = 'member-fixture-role'
const REMOVE_MEMBER = 'member-fixture-remove'

const ROUTES: Array<{ name: string; file: string; call: string }> = [
  {
    name: 'admin/members/role',
    file: 'src/server/handlers/admin/members/role/route.ts',
    call: 'changeMemberRole({ ...body, actorId })',
  },
  {
    name: 'admin/members/remove',
    file: 'src/server/handlers/admin/members/remove/route.ts',
    call: 'removeMember({ ...body, actorId })',
  },
]

let store: typeof import('@learning-hub/db')
let owner: TestOwner
let workspaceId: string
let roleRoute: typeof import('@/server/handlers/admin/members/role/route')
let removeRoute: typeof import('@/server/handlers/admin/members/remove/route')

const memberRow = (id: string) =>
  store
    .getDb()
    .select()
    .from(store.workspaceMembers)
    .all()
    .find((row) => row.id === id)

beforeAll(async () => {
  store = await import('@learning-hub/db')
  owner = await makeTestOwner({ origin: ORIGIN })
  workspaceId = store.createWorkspace({
    name: 'Member actors',
    creatorId: owner.actorId,
    creatorEmail: 'owner@example.test',
    creatorLanguage: 'en',
  }).workspaceId
  for (const id of [ROLE_MEMBER, REMOVE_MEMBER]) {
    store
      .getDb()
      .insert(store.workspaceMembers)
      .values({
        id,
        workspaceId,
        email: `${id}@example.test`,
        displayName: id,
        role: 'member',
        state: 'active',
        actorId: FOREIGN_ACTOR,
      })
      .run()
  }
  roleRoute = await import('@/server/handlers/admin/members/role/route')
  removeRoute = await import('@/server/handlers/admin/members/remove/route')
})

describe('member writes take the actor from the session', () => {
  for (const route of ROUTES) {
    it(`${route.name} does not accept an actor in the body`, () => {
      const src = read(route.file)
      expect(src).not.toMatch(/actorId:\s*z\.string/)
      expect(src).not.toContain('body.actorId')
      expect(src).toContain('const actorId = principal.actorId')
      expect(src).toContain(route.call)
    })
  }

  it('a role change that names another member as the actor still acts as the session', async () => {
    expect(memberRow(ROLE_MEMBER)?.role).toBe('member')

    const res = await roleRoute.POST(
      owner.request('/api/admin/members/role', {
        method: 'POST',
        json: {
          workspaceId,
          memberId: ROLE_MEMBER,
          newRole: 'admin',
          actorId: FOREIGN_ACTOR,
        },
      }),
    )

    expect(res.status).toBe(200)
    expect(memberRow(ROLE_MEMBER)?.role).toBe('admin')
  })

  it('a removal that names another member as the actor still acts as the session', async () => {
    expect(memberRow(REMOVE_MEMBER)?.state).toBe('active')

    const res = await removeRoute.POST(
      owner.request('/api/admin/members/remove', {
        method: 'POST',
        json: {
          workspaceId,
          memberId: REMOVE_MEMBER,
          branch: 'archive',
          actorId: FOREIGN_ACTOR,
        },
      }),
    )

    expect(res.status).toBe(200)
    expect(memberRow(REMOVE_MEMBER)?.state).toBe('deleted')
    expect(memberRow(REMOVE_MEMBER)?.removalBranch).toBe('archive')
  })
})
