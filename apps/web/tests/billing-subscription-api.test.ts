/**
 * The workspace subscription over HTTP (SUB-1, spec 15.61 to 15.63, 15.76).
 *
 * What these tests hold: the screen reads one row for the period end and the renewal date, a
 * cancellation ends renewal at that date and never mid-period, an uncancel restores it, a pause
 * moves the charge by whole periods, and the notice run sends the renewal reminder once and records
 * that it did. A write needs the workspace seat and the owner role; step-up is out of 0.1 (#3127), so
 * what the trail carries for each change is the audit row this route appends, not a proof.
 */
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { ownerActorId, ownerHeaders } from './helpers/principal'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import {
  createWorkspace,
  getWorkspaceSubscription,
  openSubscriptionPeriod,
  saveWorkspaceSubscription,
} from '@learning-hub/db'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-subscription-')), 'db.sqlite')

let route: typeof import('../src/server/handlers/billing/subscription/route')
/**
 * The period under test starts twenty days ago, so the row is live whenever the suite runs and the
 * dates it states come from the stored period rather than from fixtures that rot.
 */
const startOfPeriod = new Date(Date.now() - 20 * 86_400_000).toISOString()
let periodEnd: string
const monthsBetween = (from: string, to: string) => {
  const a = new Date(from)
  const b = new Date(to)
  return (b.getUTCFullYear() - a.getUTCFullYear()) * 12 + (b.getUTCMonth() - a.getUTCMonth())
}
let workspaceId: string
let emptyWorkspaceId: string

const req = (path: string, method = 'GET', body?: unknown) =>
  new Request(`http://localhost/api/${path}`, {
    method,
    headers: {
      ...ownerHeaders(),
      ...(body === undefined ? {} : { 'content-type': 'application/json' }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  })

const anonymous = (path: string) => new Request(`http://localhost/api/${path}`)

const read = async (id = workspaceId) =>
  (await route.GET(req(`billing/subscription?workspaceId=${id}`))).json()

const send = (body: Record<string, unknown>) =>
  route.POST(req('billing/subscription', 'POST', { workspaceId, ...body }))

beforeAll(async () => {
  route = await import('../src/server/handlers/billing/subscription/route')
  workspaceId = createWorkspace({
    name: 'Subscription Study',
    creatorId: ownerActorId(),
    creatorEmail: 'owner@example.com',
    creatorLanguage: 'en',
  }).workspaceId
  emptyWorkspaceId = createWorkspace({
    name: 'Never Subscribed',
    creatorId: ownerActorId(),
    creatorEmail: 'owner@example.com',
    creatorLanguage: 'en',
  }).workspaceId
  openSubscriptionPeriod({
    workspaceId,
    planId: 'pro',
    billingPeriod: 'monthly',
    periodStart: startOfPeriod,
    seats: 3,
  })
  const opened = getWorkspaceSubscription(workspaceId)
  if (!opened) throw new Error('the period did not open')
  periodEnd = opened.periodEnd
})

describe('reading the row', () => {
  it('answers the period end and the renewal date from the stored row', async () => {
    const body = await read()
    expect(body.subscription.planId).toBe('pro')
    expect(body.subscription.periodEnd).toBe(periodEnd)
    expect(body.renewalOn).toBe(periodEnd)
    expect(body.line).toEqual({ key: 's6l.billing.renewsOn', date: periodEnd.slice(0, 10) })
    // The gate is out of 0.1, so the screen is not told to arm a proof it cannot take (#3127).
    expect(body.stepUp).toBeUndefined()
  })

  it('says no period is open for a workspace that never subscribed', async () => {
    const body = await read(emptyWorkspaceId)
    expect(body.subscription).toBeNull()
    expect(body.statement).toBe('s6l.billing.noRenewal')
  })

  it('refuses an unauthenticated read', async () => {
    const res = await route.GET(anonymous('billing/subscription'))
    expect(res.status).toBeGreaterThanOrEqual(401)
  })
})

describe('changing the row', () => {
  it('cancels at the period end, then restores the renewal in one action', async () => {
    const cancelled = await send({ action: 'cancel', reasonChoice: 'price' })
    expect(cancelled.status).toBe(200)
    const cancelBody = await cancelled.json()
    expect(cancelBody.effectiveAt).toBe(periodEnd)
    expect(cancelBody.subscription.cancelAtPeriodEnd).toBe(true)
    expect(cancelBody.subscription.cancelReason).toBe('price')
    expect(cancelBody.event.reasonChoice).toBe('price')

    const afterCancel = await read()
    expect(afterCancel.line).toEqual({ key: 's6l.billing.endsOn', date: periodEnd.slice(0, 10) })
    expect(afterCancel.renewalOn).toBeNull()

    const restored = await send({ action: 'uncancel' })
    expect(restored.status).toBe(200)
    const restoredBody = await restored.json()
    expect(restoredBody.subscription.cancelAtPeriodEnd).toBe(false)
    expect((await read()).renewalOn).toBe(periodEnd)
  })

  it('pauses by whole periods from the renewal date and resumes early', async () => {
    const paused = await send({ action: 'pause', periods: 2 })
    expect(paused.status).toBe(200)
    const pauseBody = await paused.json()
    // Two whole periods from the renewal date, in the same month arithmetic the period uses.
    expect(monthsBetween(periodEnd, pauseBody.resumeAt)).toBe(2)
    expect(pauseBody.mechanism).toBe('app-skips-the-charge')
    expect(pauseBody.limitsWhilePaused).toBe('free')
    expect(pauseBody.retentionLine).toMatch(/retention schedule/)
    expect(pauseBody.reminderOn).toBe(
      new Date(new Date(pauseBody.resumeAt).getTime() - 3 * 86_400_000).toISOString().slice(0, 10),
    )
    expect(pauseBody.subscription.state).toBe('paused')

    const afterPause = await read()
    expect(afterPause.line).toEqual({
      key: 's6l.billing.pausedUntil',
      date: pauseBody.resumeAt.slice(0, 10),
    })

    const resumed = await send({ action: 'resume', early: true })
    expect(resumed.status).toBe(200)
    const resumeBody = await resumed.json()
    expect(resumeBody.kind).toBe('early')
    expect(resumeBody.subscription.state).toBe('active')
    expect(resumeBody.subscription.pauseUntil).toBeNull()
  })

  it('records each money write on the trail', async () => {
    const { getDb, workspaceAuditLog, workspaceSubscriptions } = await import('@learning-hub/db')
    const { eq } = await import('drizzle-orm')
    const row = getDb()
      .select()
      .from(workspaceSubscriptions)
      .where(eq(workspaceSubscriptions.workspaceId, workspaceId))
      .get()
    expect(row).toBeTruthy()

    const changes = getDb()
      .select()
      .from(workspaceAuditLog)
      .where(eq(workspaceAuditLog.workspaceId, workspaceId))
      .all()
      .filter((e) => e.action === 'billing.subscription.changed')
    // cancel, uncancel, pause and resume each left one, and each names the subscription row it
    // changed rather than the workspace or an invoice.
    expect(changes.length).toBeGreaterThanOrEqual(4)
    expect(changes.every((e) => e.target === String(row?.id))).toBe(true)
    const named = changes.map((e) => (e.newValue as { change?: string } | null)?.change)
    expect(named).toEqual(expect.arrayContaining(['cancel', 'uncancel', 'pause', 'resume']))
    // No step-up row is claimed, because none was taken (#3127).
    const proofs = getDb()
      .select()
      .from(workspaceAuditLog)
      .where(eq(workspaceAuditLog.workspaceId, workspaceId))
      .all()
      .filter((e) => e.action === 'billing.money.step_up_proved')
    expect(proofs).toEqual([])
  })

  it('rolls the change back when its audit row cannot be written', async () => {
    // The row and the audit entry are one transaction, so a change may not survive a trail that
    // failed to record it: the append cannot be skipped by a write that succeeds.
    const trail = await import('@learning-hub/db/repos/workspace-audit-trail')
    const spy = vi.spyOn(trail, 'appendAuditEvent')
    spy.mockImplementationOnce(() => {
      throw new Error('the audit store is down')
    })
    try {
      const res = await send({ action: 'cancel', reasonChoice: 'price' })
      expect(res.status).toBeGreaterThanOrEqual(500)
    } finally {
      spy.mockRestore()
    }
    expect(getWorkspaceSubscription(workspaceId)?.cancelAtPeriodEnd).toBe(false)
  })

  it('refuses a pause that is not one, two or three periods', async () => {
    const res = await send({ action: 'pause', periods: 5 })
    expect(res.status).toBe(400)
  })

  it('refuses a cancellation that still carries the free text', async () => {
    // The free text is not collected, because there is no store for the cancellation event to land
    // in (owner ruling, 2026-12-08). The field is gone from the body rather than accepted and
    // dropped: the cancel body is `.strict()`, so a caller that still sends it gets the same 400 an
    // unknown field gets anywhere else in this route, and nothing is cancelled.
    const res = await send({ action: 'cancel', reasonChoice: 'price', reasonText: 'too expensive' })
    expect(res.status).toBe(400)
    expect(getWorkspaceSubscription(workspaceId)?.cancelAtPeriodEnd).toBe(false)
  })
})

describe('the notice run', () => {
  it('sends the renewal reminder once, and records it on the row', async () => {
    const row = getWorkspaceSubscription(workspaceId)
    if (!row) throw new Error('the row disappeared')
    const renewalAt = new Date(Date.now() + 3 * 86_400_000).toISOString()
    saveWorkspaceSubscription({ ...row, state: 'active', renewalAt, periodEnd: renewalAt })

    const first = await send({ action: 'notify' })
    expect(first.status).toBe(200)
    const firstBody = await first.json()
    expect(firstBody.sent).toMatchObject({ kind: 'renewal' })
    expect(getWorkspaceSubscription(workspaceId)?.lastRemindedFor).toBe(renewalAt)

    const second = await send({ action: 'notify' })
    const secondBody = await second.json()
    expect(secondBody.sent).toBeNull()
  })
})
