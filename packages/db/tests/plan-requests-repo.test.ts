/** Migration 319 and the plan-requests repository. */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import { eq } from 'drizzle-orm'
import { MIGRATIONS, assertMigrationOrder } from '../src/migrations'
import { initDb, planRequestsRepo as repo, setDb, type LearningHubDB } from '../src/index'
import { workspaceAuditLog, workspaceMembers, workspaces } from '../src/schema'

let db: LearningHubDB
const t0 = '2026-12-01T10:00:00.000Z'

beforeEach(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'pr-')), 'db.sqlite') })
  setDb(db)
  db.insert(workspaces)
    .values({
      id: 'w1',
      name: 'W',
      slug: 'w',
      planId: 'free',
      createdBy: 'own',
      createdWith: {},
      createdAt: t0,
    })
    .run()
  const m = (id: string, role: string, state: 'active' | 'suspended' = 'active') =>
    db
      .insert(workspaceMembers)
      .values({
        id,
        workspaceId: 'w1',
        email: `${id}@x.test`,
        displayName: id,
        role,
        state,
        joinedAt: t0,
      })
      .run()
  m('own', 'owner')
  m('ed', 'editor')
  m('vw', 'viewer')
  m('sus', 'editor', 'suspended')
})

const ask = (memberId: string, reason = 'need space', now = t0) =>
  repo.askForPlanChange(
    { workspaceId: 'w1', memberId, limitKey: 'hosted_storage_bytes', reason, planTo: 'paid' },
    { db, now },
  )
const auditActions = () =>
  db
    .select()
    .from(workspaceAuditLog)
    .where(eq(workspaceAuditLog.workspaceId, 'w1'))
    .all()
    .map((r) => r.action)

describe('319 plan change requests', () => {
  it('is registered once and in order', () => {
    expect(() => assertMigrationOrder(MIGRATIONS)).not.toThrow()
    expect(MIGRATIONS.filter((m) => m.id === 319)).toHaveLength(1)
  })

  it('asks once per member per limit and updates the reason on a second ask', () => {
    const a = ask('ed')
    expect(a.created).toBe(true)
    const b = ask('ed', 'still need space', '2026-12-02T10:00:00.000Z')
    expect(b.created).toBe(false)
    expect(b.request.id).toBe(a.request.id)
    expect(b.request.reason).toBe('still need space')
    expect(repo.listPlanRequests({ workspaceId: 'w1', viewerId: 'own' }, { db })).toHaveLength(1)
    expect(auditActions()).toEqual(['plan_request.created', 'plan_request.updated'])
  })

  it('refuses a non-member and a suspended member', () => {
    expect(() => ask('ghost')).toThrow(/not a member/)
    expect(() => ask('sus')).toThrow(/not a member/)
  })

  it('shows a member only their own asks and an owner all of them', () => {
    ask('ed')
    ask('vw')
    expect(repo.listPlanRequests({ workspaceId: 'w1', viewerId: 'own' }, { db })).toHaveLength(2)
    expect(
      repo.listPlanRequests({ workspaceId: 'w1', viewerId: 'ed' }, { db }).map((r) => r.memberId),
    ).toEqual(['ed'])
  })

  it('lets only a billing manager decide', () => {
    const { request } = ask('ed')
    expect(() =>
      repo.decidePlanRequest(
        { workspaceId: 'w1', requestId: request.id, deciderId: 'ed', outcome: 'approve' },
        { db },
      ),
    ).toThrow(/does not include/)
    expect(repo.canDecide('w1', 'own', { db })).toBe(true)
    expect(repo.canDecide('w1', 'ed', { db })).toBe(false)
  })

  it('approves with the facts frozen, then refuses a second decision', () => {
    const { request } = ask('ed')
    const facts = {
      currency: 'USD',
      priceDifferenceMinor: 500,
      prorationMinor: 120,
      nextInvoiceDate: '2027-01-01',
    }
    const done = repo.decidePlanRequest(
      { workspaceId: 'w1', requestId: request.id, deciderId: 'own', outcome: 'approve', facts },
      { db, now: '2026-12-01T11:00:00.000Z' },
    )
    expect(done).toMatchObject({ state: 'approved', decidedBy: 'own', decisionFacts: facts })
    expect(() =>
      repo.decidePlanRequest(
        {
          workspaceId: 'w1',
          requestId: request.id,
          deciderId: 'own',
          outcome: 'decline',
          note: 'x',
        },
        { db },
      ),
    ).toThrow(/already approved/)
    expect(db.select().from(workspaces).where(eq(workspaces.id, 'w1')).get()?.planId).toBe('free')
    expect(auditActions()).toEqual(['plan_request.created', 'plan_request.approved'])
  })

  it('needs a note to decline and delivers it to the member', () => {
    const { request } = ask('ed')
    expect(() =>
      repo.decidePlanRequest(
        { workspaceId: 'w1', requestId: request.id, deciderId: 'own', outcome: 'decline' },
        { db },
      ),
    ).toThrow(/note/)
    repo.decidePlanRequest(
      {
        workspaceId: 'w1',
        requestId: request.id,
        deciderId: 'own',
        outcome: 'decline',
        note: 'next quarter',
      },
      { db },
    )
    expect(repo.listPlanRequests({ workspaceId: 'w1', viewerId: 'ed' }, { db })[0]).toMatchObject({
      state: 'declined',
      decisionNote: 'next quarter',
    })
  })

  it('expires a lapsed ask and closes a moot one, each with an audit row', () => {
    const a = ask('ed')
    const later = '2027-01-01T10:00:00.000Z'
    const swept = repo.sweepPlanRequests(
      { workspaceId: 'w1', stillBiting: new Set(['hosted_storage_bytes']) },
      { db, now: later },
    )
    expect(swept.expired.map((r) => r.id)).toEqual([a.request.id])
    const b = ask('vw', 'x', later)
    const moot = repo.sweepPlanRequests(
      { workspaceId: 'w1', stillBiting: new Set() },
      { db, now: later },
    )
    expect(moot.moot.map((r) => r.id)).toEqual([b.request.id])
    expect(auditActions()).toEqual([
      'plan_request.created',
      'plan_request.expired',
      'plan_request.created',
      'plan_request.moot',
    ])
  })

  it('refuses an expired ask on decision', () => {
    const { request } = ask('ed')
    expect(() =>
      repo.decidePlanRequest(
        { workspaceId: 'w1', requestId: request.id, deciderId: 'own', outcome: 'approve' },
        { db, now: '2027-02-01T00:00:00.000Z' },
      ),
    ).toThrow(/expired/)
  })
})
