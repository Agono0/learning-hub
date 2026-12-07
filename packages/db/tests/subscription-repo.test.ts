/**
 * The subscription row's repository (SUB-1): one row per workspace, the derived state persisted when
 * it moves, and the notice marks that stop a reminder being sent twice.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-subscription-repo-')), 'db.db')

let db: typeof import('@learning-hub/db')

beforeAll(async () => {
  db = await import('@learning-hub/db')
  await db.initDb({ path: process.env.LEARNING_HUB_DB })
})

describe('opening and reading the row', () => {
  it('opens one period per workspace and never overwrites a row that exists', () => {
    const first = db.openSubscriptionPeriod({
      workspaceId: 'ws-a',
      planId: 'pro',
      billingPeriod: 'monthly',
      periodStart: '2026-03-01T00:00:00.000Z',
      seats: 2,
    })
    expect(first.periodEnd).toBe('2026-04-01T00:00:00.000Z')
    expect(first.renewalAt).toBe('2026-04-01T00:00:00.000Z')
    expect(first.seats).toBe(2)

    const second = db.openSubscriptionPeriod({
      workspaceId: 'ws-a',
      planId: 'team',
      billingPeriod: 'annual',
      periodStart: '2026-05-01T00:00:00.000Z',
    })
    expect(second.planId).toBe('pro')
    expect(db.listWorkspaceSubscriptions().length).toBe(1)
  })

  it('round-trips every column, including the trial reminders already sent', () => {
    const row = db.getWorkspaceSubscription('ws-a')
    if (!row) throw new Error('the row disappeared')
    db.saveWorkspaceSubscription({
      ...row,
      state: 'trialing',
      trialStartedAt: '2026-03-01T00:00:00.000Z',
      trialEndsAt: '2026-03-15T00:00:00.000Z',
      trialRemindersSent: ['midway'],
    })
    const read = db.getWorkspaceSubscription('ws-a')
    expect(read?.state).toBe('trialing')
    expect(read?.trialRemindersSent).toEqual(['midway'])
    expect(read?.trialEndsAt).toBe('2026-03-15T00:00:00.000Z')
  })
})

describe('settling the row at a moment', () => {
  it('persists a cancellation whose period ended as ended', () => {
    const row = db.getWorkspaceSubscription('ws-a')
    if (!row) throw new Error('the row disappeared')
    db.saveWorkspaceSubscription({
      ...row,
      state: 'active',
      cancelAtPeriodEnd: true,
      cancelledAt: '2026-03-10T00:00:00.000Z',
    })
    const settled = db.settleWorkspaceSubscription('ws-a', '2026-05-02T00:00:00.000Z')
    expect(settled?.state).toBe('ended')
    expect(settled?.renewalAt).toBeNull()
    // The derived state is written back, so the next reader does not recompute it.
    expect(db.getWorkspaceSubscription('ws-a')?.state).toBe('ended')
  })

  it('returns null for a workspace with no row', () => {
    expect(db.settleWorkspaceSubscription('ws-none', '2026-05-02T00:00:00.000Z')).toBeNull()
  })
})

describe('notice marks', () => {
  it('records the renewal reminder against the renewal date it was sent for', () => {
    const row = db.getWorkspaceSubscription('ws-a')
    if (!row) throw new Error('the row disappeared')
    db.saveWorkspaceSubscription({ ...row, state: 'active', renewalAt: '2026-06-01T00:00:00.000Z' })
    db.markSubscriptionNotice({
      workspaceId: 'ws-a',
      kind: 'renewal',
      at: '2026-05-25T00:00:00.000Z',
      renewalAt: '2026-06-01T00:00:00.000Z',
    })
    expect(db.getWorkspaceSubscription('ws-a')?.lastRemindedFor).toBe('2026-06-01T00:00:00.000Z')
  })

  it('records a trial mail once, and a resume notice once', () => {
    const row = db.getWorkspaceSubscription('ws-a')
    if (!row) throw new Error('the row disappeared')
    db.saveWorkspaceSubscription({ ...row, trialRemindersSent: [] })
    db.markSubscriptionNotice({
      workspaceId: 'ws-a',
      kind: 'trial-midway',
      at: '2026-03-08T00:00:00.000Z',
    })
    db.markSubscriptionNotice({
      workspaceId: 'ws-a',
      kind: 'trial-midway',
      at: '2026-03-09T00:00:00.000Z',
    })
    expect(db.getWorkspaceSubscription('ws-a')?.trialRemindersSent).toEqual(['midway'])

    db.markSubscriptionNotice({
      workspaceId: 'ws-a',
      kind: 'resume',
      at: '2026-03-20T00:00:00.000Z',
    })
    expect(db.getWorkspaceSubscription('ws-a')?.resumeNoticedAt).toBe('2026-03-20T00:00:00.000Z')
  })
})

/**
 * `listWorkspaceSubscriptions` has no caller outside the tests yet: the notice run it is written for
 * is not on main. This pins what it does today - every workspace's row comes back, and the function
 * takes no caller - so a route that wires it has to change this test on purpose, and a filter added
 * without one fails here.
 */
describe('listWorkspaceSubscriptions, the caller-less read', () => {
  it('returns every workspace row and takes no workspace argument', () => {
    db.openSubscriptionPeriod({
      workspaceId: 'ws-b',
      planId: 'team',
      billingPeriod: 'monthly',
      periodStart: '2026-03-01T00:00:00.000Z',
    })
    expect(
      db
        .listWorkspaceSubscriptions()
        .map((row) => row.workspaceId)
        .sort(),
    ).toEqual(['ws-a', 'ws-b'])
    expect(db.listWorkspaceSubscriptions.length).toBe(0)
  })
})
