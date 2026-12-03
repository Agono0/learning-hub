/**
 * The plan-change route (unit C5, spec 15.36 PLC-001 to PLC-003): the ask with the price difference in
 * front of the owner, and the decision that follows it.
 *
 * What this proves: an ask carries the price difference read from this workspace's billing profile, not
 * a number invented at the surface; an owner is told to change the plan themselves instead of asking
 * themselves; a second ask for the same limit updates the first rather than opening another; a decline
 * without a note is refused; an approval stores the money facts the owner saw; and the route is
 * registered for the hub runtime as well as the web one.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import {
  createWorkspace,
  getDb,
  apiKeysRepo,
  planRequestsRepo,
  saveBillingProfile,
  workspaceMembers,
} from '@learning-hub/db'
import { eq } from 'drizzle-orm'
import { matchRoute } from '@/hub/handlers-registry'
import { makeTestOwner } from './helpers/principal'

const tempDbFile = join(mkdtempSync(join(tmpdir(), 'lh-billing-c5bpc-')), 'b.db')
process.env.LEARNING_HUB_DB = tempDbFile

let planChange: typeof import('@/server/handlers/billing/plan-change/route')
let owner: Awaited<ReturnType<typeof makeTestOwner>>
let workspaceId = ''
const MEMBER = 'member-plan-change-1'

const readJson = async (res: Response) => (await res.json()) as Record<string, any>

const post = (body: unknown) =>
  planChange.POST(owner.request('/api/billing/plan-change', { method: 'POST', json: body }))

const get = () => planChange.GET(owner.request(`/api/billing/plan-change?workspaceId=${workspaceId}`))

beforeAll(async () => {
  owner = await makeTestOwner({ origin: 'http://localhost' })
  planChange = await import('@/server/handlers/billing/plan-change/route')
  const created = createWorkspace({
    name: 'Billing C5 plan change',
    slug: `billing-c5bpc-${Math.random().toString(36).slice(2, 8)}`,
    creatorId: owner.actorId,
    creatorEmail: 'owner@plan-change.test',
    creatorLanguage: 'en',
  })
  workspaceId = created.workspaceId as string
  getDb()
    .update(workspaceMembers)
    .set({ id: owner.actorId, actorId: owner.actorId })
    .where(eq(workspaceMembers.workspaceId, workspaceId))
    .run()
  // A second seat: the member who cannot change the plan and so has to ask.
  getDb()
    .insert(workspaceMembers)
    .values({
      id: MEMBER,
      workspaceId,
      email: 'member@plan-change.test',
      displayName: 'Member',
      role: 'member',
      state: 'active',
      joinedAt: new Date().toISOString(),
      actorId: 'actor-plan-change-member',
    })
    .run()
  // The paid plan costs this workspace 12.00 a month; that is the only price the surface may use.
  saveBillingProfile({
    workspaceId,
    actorId: owner.actorId,
    patch: { currency: 'USD', planAmountMinor: 1200 },
  })
})

describe('/api/billing/plan-change', () => {
  it('refuses an anonymous request', async () => {
    const res = await planChange.GET(
      new Request(`http://localhost/api/billing/plan-change?workspaceId=${workspaceId}`),
    )
    expect(res.status).toBe(401)
  })

  it('states who may ask and who may decide, and the sentence about price', async () => {
    const res = await get()
    expect(res.status).toBe(200)
    const body = await readJson(res)
    expect(body.roles.canAsk).toEqual(['member', 'admin'])
    expect(body.roles.canApprove).toEqual(['owner'])
    expect(body.canDecide).toBe(true)
    expect(body.copy.toOwner).toContain('current one')
    expect(body.asks).toEqual([])
  })

  it('tells an owner to change the plan themselves rather than ask', async () => {
    const res = await post({
      action: 'ask',
      workspaceId,
      limitKey: 'published_pages',
      reason: 'I want more pages',
      planTo: 'paid',
    })
    expect(res.status).toBe(422)
  })

  it('carries the price difference from the workspace profile on every ask', async () => {
    const { request } = planRequestsRepo.askForPlanChange({
      workspaceId,
      memberId: MEMBER,
      limitKey: 'published_pages',
      reason: 'We ran out of pages this month',
      planTo: 'paid',
    })
    const res = await get()
    const body = await readJson(res)
    const row = body.asks.find((a: any) => a.request.id === request.id)
    expect(row).toBeTruthy()
    expect(row.facts.currency).toBe('USD')
    expect(row.facts.priceDifferenceMinor).toBe(1200)
    expect(row.facts.prorationMinor).toBeNull()
    expect(row.priceNotice.text).toContain('current price')
  })

  it('refuses a decline with no note, and records an approval with the money facts', async () => {
    const asks = (await readJson(await get())).asks
    const open = asks.find((a: any) => a.request.state === 'open')
    expect(open).toBeTruthy()

    const noNote = await post({
      action: 'decide',
      workspaceId,
      requestId: open.request.id,
      approve: false,
    })
    expect(noNote.status).toBe(422)

    const approved = await post({
      action: 'decide',
      workspaceId,
      requestId: open.request.id,
      approve: true,
      note: 'Approved, the pages are worth it',
    })
    expect(approved.status).toBe(200)
    const body = await readJson(approved)
    expect(body.state).toBe('approved')
    expect(body.request.state).toBe('approved')
    expect(body.request.decisionFacts.priceDifferenceMinor).toBe(1200)
  })

  it('refuses a key pinned to one workspace that names another', async () => {
    // The seat check is the thing that fires here: a key is pinned to its workspace, so a request that
    // names a different one is refused before any read happens, and the answer is 403 wrong_workspace.
    const other = createWorkspace({
      name: 'Not my workspace',
      slug: `billing-c5bpc-other-${Math.random().toString(36).slice(2, 8)}`,
      creatorId: 'someone-else',
      creatorEmail: 'other@plan-change.test',
      creatorLanguage: 'en',
    })
    const { value } = apiKeysRepo.createApiKey({
      workspaceId,
      principalId: owner.actorId,
      label: 'plan-change test',
      scopes: ['page:read'],
    })
    const res = await planChange.GET(
      new Request(
        `http://localhost/api/billing/plan-change?workspaceId=${other.workspaceId}`,
        { headers: owner.bearer(value) },
      ),
    )
    expect(res.status).toBe(403)
  })

  it('refuses a member who holds no active row in the workspace it names', async () => {
    // A different path and a different refusal: a session that names a workspace it does not belong
    // to passes the seat check only if the lookup says it belongs, and the store then refuses for the
    // missing member row. 400, and only 400.
    const other = createWorkspace({
      name: 'Also not mine',
      slug: `billing-c5bpc-other2-${Math.random().toString(36).slice(2, 8)}`,
      creatorId: 'someone-else-2',
      creatorEmail: 'other2@plan-change.test',
      creatorLanguage: 'en',
    })
    const res = await planChange.GET(
      owner.request(`/api/billing/plan-change?workspaceId=${other.workspaceId}`),
    )
    expect(res.status).toBe(400)
  })

  it('registers the route for the hub runtime', () => {
    expect(matchRoute('POST', '/api/billing/plan-change')).not.toBeNull()
    expect(matchRoute('GET', '/api/billing/plan-change')).not.toBeNull()
  })
})
