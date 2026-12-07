/**
 * SUS-001 rule 2 on the tenancy surface: a suspended workspace accepts no new hosted work, and its
 * reads keep working.
 *
 * The rule has two halves and both are tested here, because a guard that refuses everything is a
 * lockout rather than a suspension: every group that is refused while suspended is also shown
 * succeeding on a workspace that is not, and the invite list is shown still answering 200 while
 * suspended (reading is never refused).
 *
 * One path per group: the invite surface (`workspaces/invites/extend`), the seat surface
 * (`admin/members/remove`), the domain surface (`workspaces/domains`) and the settings surface
 * (`admin/settings`).
 *
 * Tenancy ids only. These routes name `workspaces.id`; the page-content routes name
 * `page_workspaces.id`, which has no link to the tenant yet, so nothing here covers them.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { eq } from 'drizzle-orm'
import {
  acceptInvite,
  createInvite,
  createWorkspace,
  getDb,
  workspaceMembers,
  workspaceSuspensions,
} from '@learning-hub/db'
import { makeTestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-susp-writes-')), 'writes.db')

let extend: typeof import('@/server/handlers/workspaces/invites/extend/route')
let invites: typeof import('@/server/handlers/workspaces/invites/route')
let remove: typeof import('@/server/handlers/admin/members/remove/route')
let domains: typeof import('@/server/handlers/workspaces/domains/route')
let settings: typeof import('@/server/handlers/admin/settings/route')
let scheduleDelete: typeof import('@/server/handlers/admin/workspace/delete/route')
let cancelDelete: typeof import('@/server/handlers/admin/workspace/delete/cancel/route')
let owner: Awaited<ReturnType<typeof makeTestOwner>>

const json = (body: unknown) => ({
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify(body),
})

let seq = 0
function workspace() {
  seq += 1
  const created = createWorkspace({
    name: `Susp ${seq}`,
    slug: `susp-${seq}-${Math.random().toString(36).slice(2, 6)}`,
    creatorId: `u-susp-${seq}`,
    creatorEmail: 'owner@susp.test',
    creatorLanguage: 'en',
  })
  getDb()
    .update(workspaceMembers)
    .set({ actorId: owner.actorId })
    .where(eq(workspaceMembers.workspaceId, created.workspaceId))
    .run()
  // The delete confirmation types the workspace's name, so the helper hands it back with the row.
  return { ...created, name: `Susp ${seq}` }
}

function suspend(workspaceId: string) {
  getDb()
    .insert(workspaceSuspensions)
    .values({
      workspaceId,
      reason: 'owner-request',
      sinceMs: Date.now(),
      endsAtMs: null,
      setBy: owner.actorId,
    })
    .run()
}

function lift(workspaceId: string) {
  getDb().delete(workspaceSuspensions).where(eq(workspaceSuspensions.workspaceId, workspaceId)).run()
}

function memberOf(workspaceId: string): string {
  return getDb()
    .select({ id: workspaceMembers.id })
    .from(workspaceMembers)
    .where(eq(workspaceMembers.workspaceId, workspaceId))
    .get()!.id
}

/** A second active member, so the removal route has someone to remove. */
function seatSecondMember(workspaceId: string, actorId: string, email: string): string {
  const invite = createInvite({ workspaceId, actorId, email, role: 'viewer' })
  const joined = acceptInvite({ token: invite.token, signedInEmail: email, acceptedBy: email })
  return joined.memberId
}

const extendCall = (workspaceId: string, inviteId: string) =>
  extend.POST(
    owner.request(
      '/api/workspaces/invites/extend',
      json({ workspaceId, actorId: memberOf(workspaceId), inviteId }),
    ),
  )

const removeCall = (workspaceId: string, memberId: string) =>
  remove.POST(
    owner.request(
      '/api/admin/members/remove',
      json({ workspaceId, memberId, branch: 'archive', reassignTo: memberOf(workspaceId) }),
    ),
  )

const domainsCall = (workspaceId: string, domain: string) =>
  domains.POST(
    owner.request('/api/workspaces/domains', json({ workspaceId, actorId: memberOf(workspaceId), domain })),
  )

const scheduleDeleteCall = (workspaceId: string, typedName: string) =>
  scheduleDelete.POST(
    owner.request(
      '/api/admin/workspace/delete',
      json({ workspaceId, actorId: memberOf(workspaceId), typedName }),
    ),
  )

const cancelDeleteCall = (workspaceId: string) =>
  cancelDelete.POST(
    owner.request(
      '/api/admin/workspace/delete/cancel',
      json({ workspaceId, actorId: memberOf(workspaceId) }),
    ),
  )

const settingsCall = (workspaceId: string) =>
  settings.PATCH(
    owner.request('/api/admin/settings', {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ workspaceId, key: 'weekStart', value: 'sunday' }),
    }),
  )

beforeAll(async () => {
  owner = await makeTestOwner({ origin: 'http://localhost' })
  extend = await import('@/server/handlers/workspaces/invites/extend/route')
  invites = await import('@/server/handlers/workspaces/invites/route')
  remove = await import('@/server/handlers/admin/members/remove/route')
  domains = await import('@/server/handlers/workspaces/domains/route')
  settings = await import('@/server/handlers/admin/settings/route')
  scheduleDelete = await import('@/server/handlers/admin/workspace/delete/route')
  cancelDelete = await import('@/server/handlers/admin/workspace/delete/cancel/route')
})

describe('a suspended workspace accepts no new hosted work (SUS-001 rule 2)', () => {
  it('refuses an invite extension on the invite surface', async () => {
    const { workspaceId } = workspace()
    const invite = createInvite({
      workspaceId,
      actorId: memberOf(workspaceId),
      email: 'extend@susp.test',
      role: 'viewer',
    })
    suspend(workspaceId)
    const res = await extendCall(workspaceId, invite.inviteId)
    expect(res.status).toBe(423)
    expect((await res.json()).code).toBe('workspace_suspended')
    lift(workspaceId)
    expect((await extendCall(workspaceId, invite.inviteId)).status).toBe(200)
  })

  it('refuses removing a member on the seat surface', async () => {
    const { workspaceId } = workspace()
    const second = seatSecondMember(workspaceId, memberOf(workspaceId), 'gone@susp.test')
    suspend(workspaceId)
    const res = await removeCall(workspaceId, second)
    expect(res.status).toBe(423)
    expect((await res.json()).code).toBe('workspace_suspended')
    lift(workspaceId)
    expect((await removeCall(workspaceId, second)).status).toBe(200)
  })

  it('refuses registering a domain on the domain surface', async () => {
    const { workspaceId } = workspace()
    suspend(workspaceId)
    const res = await domainsCall(workspaceId, 'team-suspended.example')
    expect(res.status).toBe(423)
    expect((await res.json()).code).toBe('workspace_suspended')
    lift(workspaceId)
    expect((await domainsCall(workspaceId, 'team-suspended.example')).status).toBe(201)
  })

  it('refuses a settings write on the settings surface', async () => {
    const { workspaceId } = workspace()
    suspend(workspaceId)
    const res = await settingsCall(workspaceId)
    expect(res.status).toBe(423)
    expect((await res.json()).code).toBe('workspace_suspended')
    lift(workspaceId)
    expect((await settingsCall(workspaceId)).status).toBe(200)
  })

  it('refuses scheduling a delete while suspended', async () => {
    const { workspaceId, name } = workspace()
    suspend(workspaceId)
    const res = await scheduleDeleteCall(workspaceId, name)
    expect(res.status).toBe(423)
    expect((await res.json()).code).toBe('workspace_suspended')
    lift(workspaceId)
    expect((await scheduleDeleteCall(workspaceId, name)).status).toBe(200)
  })

  it('still lets a suspended workspace cancel the delete it scheduled before the suspension', async () => {
    // The clock has to be running for a cancel to mean anything, so the schedule is made first.
    const { workspaceId, name } = workspace()
    expect((await scheduleDeleteCall(workspaceId, name)).status).toBe(200)
    suspend(workspaceId)
    // Cancelling a scheduled delete is the way out of a destructive state rather than new hosted
    // work, so a suspension does not refuse it: see the exclusion list on `assertHostedWorkAllowed`.
    const res = await cancelDeleteCall(workspaceId)
    expect(res.status).toBe(200)
  })

  it('keeps reading: the invite list still answers while suspended', async () => {
    const { workspaceId } = workspace()
    suspend(workspaceId)
    const res = await invites.GET(
      owner.request(
        `/api/workspaces/invites?workspaceId=${workspaceId}&viewerId=${memberOf(workspaceId)}`,
      ),
    )
    expect(res.status).toBe(200)
  })
})
