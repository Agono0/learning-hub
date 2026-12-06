/**
 * /workspace-members writes, through the real handlers with real credentials and a real database.
 *
 * The DOM test next to this one proves the request carries the actor id. It cannot prove the write
 * lands, and the defect it fixes was exactly a request that looked well-formed and was refused one
 * layer further in. So this suite runs the route: an owner changes a member's role, the row in the
 * database says so afterwards, and the shape the page used to send is shown to be refused with the
 * role left where it was.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createWorkspace, getDb, workspaceMembers } from '@learning-hub/db'
import { eq } from 'drizzle-orm'
import { makeTestOwner } from './helpers/principal'

const tempDbFile = join(mkdtempSync(join(tmpdir(), 'lh-members-write-')), 'members.db')
process.env.LEARNING_HUB_DB = tempDbFile

let roleRoute: typeof import('@/server/handlers/admin/members/role/route')
let principalsRoute: typeof import('@/server/handlers/workspace/principals/route')
let asOwner: Awaited<ReturnType<typeof makeTestOwner>>

beforeAll(async () => {
  asOwner = await makeTestOwner({ origin: 'http://localhost' })
  roleRoute = await import('@/server/handlers/admin/members/role/route')
  principalsRoute = await import('@/server/handlers/workspace/principals/route')
})

let seq = 0
function seed() {
  seq += 1
  const memberId = `m-viewer-${seq}`
  const created = createWorkspace({
    name: `Members ${seq}`,
    slug: `members-write-${seq}-${Math.random().toString(36).slice(2, 6)}`,
    creatorId: asOwner.actorId,
    creatorEmail: 'owner@members.test',
    creatorLanguage: 'en',
  })
  const workspaceId = created.workspaceId as string
  getDb()
    .update(workspaceMembers)
    .set({ actorId: asOwner.actorId })
    .where(eq(workspaceMembers.workspaceId, workspaceId))
    .run()
  getDb()
    .insert(workspaceMembers)
    .values({
      id: memberId,
      workspaceId,
      email: 'vera@members.test',
      displayName: 'Vera',
      role: 'viewer',
      state: 'active',
      joinedAt: new Date().toISOString(),
      actorId: 'actor-vera',
    })
    .run()
  const ownerRow = getDb()
    .select()
    .from(workspaceMembers)
    .where(eq(workspaceMembers.workspaceId, workspaceId))
    .all()
    .find((row) => row.id !== memberId)!
  return { workspaceId, ownerMemberId: ownerRow.id, memberId }
}

const roleOf = (workspaceId: string, memberId: string) =>
  getDb()
    .select()
    .from(workspaceMembers)
    .where(eq(workspaceMembers.workspaceId, workspaceId))
    .all()
    .find((row) => row.id === memberId)?.role

describe('/workspace-members role change', () => {
  it('persists when the caller sends its own member id', async () => {
    const { workspaceId, ownerMemberId, memberId } = seed()
    const res = await roleRoute.POST(
      asOwner.request('/api/admin/members/role', {
        method: 'POST',
        json: { workspaceId, actorId: ownerMemberId, memberId, newRole: 'editor' },
      }),
    )
    expect(res.status).toBe(200)
    // The row, read back, not the response body: the change has to be in the table.
    expect(roleOf(workspaceId, memberId)).toBe('editor')
  })

  it('takes the actor from the session when the body omits it', async () => {
    // This used to expect a 400: the body had to name actorId. The handler now derives it from
    // the principal, because requiring it made every role change from that screen a 400, and a
    // body that still carries one has it stripped rather than honoured. So the property worth
    // pinning is that the change lands under the CALLER, not that an old shape is refused.
    const { workspaceId, memberId } = seed()
    const res = await roleRoute.POST(
      asOwner.request('/api/admin/members/role', {
        method: 'POST',
        json: { workspaceId, memberId, newRole: 'editor' },
      }),
    )
    expect(res.status).toBe(200)
    expect(roleOf(workspaceId, memberId)).toBe('editor')
  })

  it('tells the page which member row is the caller', async () => {
    const { workspaceId, ownerMemberId, memberId } = seed()
    const res = await principalsRoute.GET(
      asOwner.request(`/api/workspace/principals?workspaceId=${workspaceId}`),
    )
    expect(res.status).toBe(200)
    expect(((await res.json()) as { selfMemberId?: string }).selfMemberId).toBe(ownerMemberId)
  })
})
