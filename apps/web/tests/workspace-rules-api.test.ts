/**
 * WS-1: the workspace rules route, through the real handlers with real credentials.
 *
 * Proves the suspension answer (hosted work refused, reads kept, only the owner's own pause is
 * the owner's to lift), the deletion answer (every public surface answers the one not-found),
 * the member boundary (admin fields only, coarse activity), and the terms gate on joining.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { eq } from 'drizzle-orm'
import {
  createInvite,
  createWorkspace,
  getDb,
  saveEntitlementInputs,
  scheduleWorkspaceDelete,
  workspaceMembers,
  workspaceSuspensions,
} from '@learning-hub/db'
import { makeTestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-ws-rules-')), 'rules.db')

let rules: typeof import('@/server/handlers/admin/workspace-rules/route')
let invites: typeof import('@/server/handlers/workspaces/invites/route')
let accept: typeof import('@/server/handlers/invites/accept/route')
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
    name: `Rules ${seq}`,
    slug: `rules-${seq}-${Math.random().toString(36).slice(2, 6)}`,
    creatorId: `u-rules-${seq}`,
    creatorEmail: 'owner@rules.test',
    creatorLanguage: 'en',
  })
  getDb()
    .update(workspaceMembers)
    .set({ actorId: owner.actorId, lastActivityDate: '2020-01-01' })
    .where(eq(workspaceMembers.workspaceId, created.workspaceId))
    .run()
  return created
}
/**
 * A workspace whose plan has no seat limit. The free plan carries one seat and the workspace's own
 * owner holds it, so a second member is refused with `no_seat` before anything this file is about
 * runs; that refusal is the seat cap's job and `seat-cap-from-plan.test.ts` covers it.
 */
function paid(workspaceId: string): string {
  saveEntitlementInputs({
    workspaceId,
    planId: 'paid',
    grants: [],
    restrictions: [],
    resolvedAt: new Date().toISOString(),
    source: 'billing',
  })
  return workspaceId
}

const read = async (workspaceId: string) =>
  rules.GET(owner.request(`/api/admin/workspace-rules?workspaceId=${workspaceId}&tz=UTC`))

beforeAll(async () => {
  owner = await makeTestOwner({ origin: 'http://localhost' })
  rules = await import('@/server/handlers/admin/workspace-rules/route')
  invites = await import('@/server/handlers/workspaces/invites/route')
  accept = await import('@/server/handlers/invites/accept/route')
})

describe('GET /api/admin/workspace-rules', () => {
  it('refuses an anonymous caller', async () => {
    const res = await rules.GET(
      new Request('http://localhost/api/admin/workspace-rules?workspaceId=x', {
        headers: { host: 'localhost' },
      }),
    )
    expect(res.status).toBe(401)
  })

  it('an active workspace accepts work and its member rows are admin fields only', async () => {
    const { workspaceId } = workspace()
    const body = await (await read(workspaceId)).json()
    expect(body.state.acceptsHostedWork).toBe(true)
    expect(body.members.leakedFields).toEqual([])
    expect(body.members.rows[0].activity.step).toBe('month')
    expect(Object.keys(body.members.rows[0].fields)).not.toContain('lastActiveDay')
  })
})

describe('suspension', () => {
  it('refuses new hosted work, keeps reads, and the owner lifts only the pause they asked for', async () => {
    const { workspaceId, ownerMemberId } = workspace() as {
      workspaceId: string
      ownerMemberId?: string
    }
    void ownerMemberId
    const suspend = await rules.POST(
      owner.request('/api/admin/workspace-rules', json({ action: 'suspend', workspaceId })),
    )
    expect(suspend.status).toBe(200)

    const body = await (await read(workspaceId)).json()
    expect(body.state.acceptsHostedWork).toBe(false)
    expect(body.state.readsAndExportsWork).toBe(true)
    expect(body.state.banner.state).toBe('suspended')
    expect(body.state.deletionMayStart).toBe(false)

    const invite = await invites.POST(
      owner.request(
        '/api/workspaces/invites',
        json({
          workspaceId,
          actorId: await memberOf(workspaceId),
          email: 'a@b.test',
          role: 'viewer',
        }),
      ),
    )
    expect(invite.status).toBe(423)
    expect((await invite.json()).code).toBe('workspace_suspended')

    // A suspension for another reason is not the owner's to lift.
    getDb()
      .update(workspaceSuspensions)
      .set({ reason: 'reported-abuse' })
      .where(eq(workspaceSuspensions.workspaceId, workspaceId))
      .run()
    const refused = await rules.POST(
      owner.request('/api/admin/workspace-rules', json({ action: 'lift', workspaceId })),
    )
    expect(refused.status).toBeGreaterThanOrEqual(400)
    getDb()
      .update(workspaceSuspensions)
      .set({ reason: 'owner-request' })
      .where(eq(workspaceSuspensions.workspaceId, workspaceId))
      .run()
    const lifted = await rules.POST(
      owner.request('/api/admin/workspace-rules', json({ action: 'lift', workspaceId })),
    )
    expect(lifted.status).toBe(200)
    expect((await (await read(workspaceId)).json()).state.acceptsHostedWork).toBe(true)
  })
})

async function memberOf(workspaceId: string): Promise<string> {
  const row = getDb()
    .select({ id: workspaceMembers.id })
    .from(workspaceMembers)
    .where(eq(workspaceMembers.workspaceId, workspaceId))
    .get()
  return row!.id
}

describe('deletion', () => {
  it('a scheduled delete answers every public surface with the one not-found', async () => {
    const workspaceId = paid(workspace().workspaceId)
    const actorId = await memberOf(workspaceId)
    createInvite({ workspaceId, actorId, email: 'x@y.test', role: 'viewer' })
    const before = await (await read(workspaceId)).json()
    expect(before.deletion.publicSurfaces).toEqual([{ surface: 'join-link', state: 'serving' }])

    scheduleWorkspaceDelete({ workspaceId, actorId, typedName: `Rules ${seq}` })
    const after = await (await read(workspaceId)).json()
    expect(after.deletion.scheduled).toBe(true)
    expect(after.deletion.publicSurfaces).toEqual([{ surface: 'join-link', state: 'not-found' }])
    expect(after.deletion.publicAnswer).toEqual({ status: 404, body: 'Not found.' })
  })
})

describe('terms', () => {
  it('the owner sets terms; joining without an explicit acceptance is refused, with it is recorded', async () => {
    const workspaceId = paid(workspace().workspaceId)
    const actorId = await memberOf(workspaceId)
    const set = await rules.POST(
      owner.request(
        '/api/admin/workspace-rules',
        json({ action: 'set-terms', workspaceId, text: 'Be kind.' }),
      ),
    )
    expect(set.status).toBe(200)
    expect((await set.json()).terms.version).toBe(1)

    const made = createInvite({ workspaceId, actorId, email: 'new@y.test', role: 'viewer' }) as {
      token: string
    }
    const accepted = (acceptTerms?: boolean) =>
      accept.POST(
        owner.request(
          '/api/invites/accept',
          json({
            token: made.token,
            signedInEmail: 'new@y.test',
            acceptedBy: 'self',
            ...(acceptTerms === undefined ? {} : { acceptTerms }),
          }),
        ),
      )
    const refused = await accepted()
    expect(refused.status).toBe(409)
    const refusal = await refused.json()
    expect(refusal.code).toBe('terms_required')

    const ok = await accepted(true)
    expect(ok.status).toBe(201)
    const body = await (await read(workspaceId)).json()
    expect(body.terms.current.version).toBe(1)
    expect(body.terms.acceptedCurrent).toBeGreaterThanOrEqual(1)
  })
})
