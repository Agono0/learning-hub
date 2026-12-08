/**
 * SUB-1: the subscription row is the one source the billing modules read.
 *
 * Every test here stands on the row and asks a real module for its decision, so the file proves the
 * claim the task makes - that the eight modules which had nothing to read now read one row - rather
 * than testing the adapters in isolation. The date arithmetic is checked at the edges that bite: a
 * month that clamps (31 January plus one month), the day before a renewal, the renewal day, and the
 * day after a period ended.
 */
import { describe, expect, it } from 'vitest'
import { decideCancel, decideUncancel, paidFeaturesActive } from '../src/billing/cancellation'
import { cancel, confirmScreen, reasonReport } from '../src/billing/cancellation-reason'
import { addPeriods, decidePause, decideResume, pausedAccess } from '../src/billing/pause'
import { pauseOffer } from '../src/billing/pause-subscription'
import { planReminder } from '../src/billing/renewal-reminder'
import { nextTrialReminder } from '../src/billing/trial-reminders'
import {
  applyCancel,
  applyPause,
  applyResume,
  applyUncancel,
  cancelInput,
  daysUntil,
  pauseInput,
  periodSwitchRequest,
  renewalReminder,
  renewalState,
  renewsOn,
  settleSubscription,
  subscriptionFromPeriod,
  subscriptionLine,
  subscriptionNotice,
  subscriptionSummary,
  trialReminder,
  trialState,
  uncancelInput,
  type SubscriptionRow,
} from '../src/billing/subscription-row'

function monthly(overrides: Partial<SubscriptionRow> = {}): SubscriptionRow {
  return {
    ...subscriptionFromPeriod({
      workspaceId: 'ws-1',
      planId: 'pro',
      billingPeriod: 'monthly',
      periodStart: '2026-01-15T00:00:00.000Z',
      seats: 3,
    }),
    ...overrides,
  }
}

describe('the row a paid period opens with (SUB-1)', () => {
  it('ends one whole period after it starts, clamping to the month it lands in', () => {
    const row = subscriptionFromPeriod({
      workspaceId: 'ws-1',
      planId: 'pro',
      billingPeriod: 'monthly',
      periodStart: '2026-01-31T09:00:00.000Z',
    })
    // 31 January plus one month is 28 February, not 3 March: the clamp is the pause module's rule.
    expect(row.periodEnd).toBe('2026-02-28T09:00:00.000Z')
    expect(row.renewalAt).toBe(row.periodEnd)
    expect(renewsOn(row)).toBe(row.periodEnd)
    expect(row.seats).toBe(1)
    expect(addPeriods('2026-01-31T09:00:00.000Z', 'month', 1)).toBe(row.periodEnd)
  })

  it('states the renewal date in one line, and the days left from it', () => {
    const row = monthly()
    expect(subscriptionLine(row)).toEqual({ key: 's6l.billing.renewsOn', date: '2026-02-15' })
    expect(daysUntil('2026-02-15T00:00:00.000Z', '2026-02-08T00:00:00.000Z')).toBe(7)
    expect(daysUntil('2026-02-15T00:00:00.000Z', '2026-02-16T00:00:00.000Z')).toBe(-1)
  })
})

describe('cancellation reads the row (CNL-001 to CNL-003)', () => {
  it('ends renewal at the row period end and never mid-period', () => {
    const row = monthly()
    const now = '2026-01-20T00:00:00.000Z'
    const decision = decideCancel(
      cancelInput(row, { actorIsOwner: true, reauthenticated: true, now, pendingPlanChange: null }),
    )
    expect(decision.allowed).toBe(true)
    if (!decision.allowed) return
    expect(decision.effectiveAt).toBe(row.periodEnd)
    expect(decision.confirm.endsAt).toBe(row.periodEnd)
    expect(decision.confirm.neverHappens.length).toBe(3)

    const applied = applyCancel(row, decision, { at: now, reasonChoice: 'price' })
    expect(applied.row.cancelAtPeriodEnd).toBe(true)
    expect(applied.row.cancelledAt).toBe(now)
    expect(applied.row.cancelReason).toBe('price')
    // The enumerated reason is the whole answer: the free text is not collected (owner ruling,
    // 2026-12-08), so the event carries none and the row never did.
    expect(applied.event?.reasonText).toBeNull()
    // The paid terms still run: only renewal stopped.
    expect(applied.row.state).toBe('active')
    expect(renewsOn(applied.row)).toBeNull()
    expect(paidFeaturesActive(now, applied.row.periodEnd)).toBe(true)
    expect(subscriptionLine(applied.row)).toEqual({
      key: 's6l.billing.endsOn',
      date: '2026-02-15',
    })
  })

  it('refuses a second cancellation, and a cancellation of a period that already ended', () => {
    const row = monthly()
    const cancelled = { ...row, cancelAtPeriodEnd: true }
    expect(
      decideCancel(
        cancelInput(cancelled, {
          actorIsOwner: true,
          reauthenticated: true,
          now: '2026-01-20T00:00:00.000Z',
          pendingPlanChange: null,
        }),
      ).allowed,
    ).toBe(false)
    expect(
      decideCancel(
        cancelInput(row, {
          actorIsOwner: true,
          reauthenticated: true,
          now: '2026-02-16T00:00:00.000Z',
          pendingPlanChange: null,
        }),
      ).allowed,
    ).toBe(false)
  })

  it('uncancels in one action while the period runs, and restores the renewal date', () => {
    const row = monthly()
    const now = '2026-01-20T00:00:00.000Z'
    const cancelled = applyCancel(
      row,
      decideCancel(
        cancelInput(row, {
          actorIsOwner: true,
          reauthenticated: true,
          now,
          pendingPlanChange: null,
        }),
      ),
      { at: now },
    ).row
    const decision = decideUncancel(
      uncancelInput(cancelled, {
        actorIsOwner: true,
        reauthenticated: true,
        now,
        paymentMethodStillValid: true,
      }),
    )
    expect(decision.allowed).toBe(true)
    const restored = applyUncancel(cancelled, decision, { at: now })
    expect(restored.cancelAtPeriodEnd).toBe(false)
    expect(restored.cancelledAt).toBeNull()
    expect(renewsOn(restored)).toBe(row.renewalAt)
  })

  it('attaches the optional reason to the cancellation event, not to a profile', () => {
    const row = monthly()
    const at = '2026-01-20T00:00:00.000Z'
    const event = cancel({ workspaceId: row.workspaceId, at, reasonChoice: 'price' })
    expect(event.event.reasonChoice).toBe('price')
    expect(confirmScreen().optional).toBe(true)
    const report = reasonReport({
      cancellations: [event.event],
      from: '2026-01-01T00:00:00.000Z',
      to: '2026-02-01T00:00:00.000Z',
    })
    expect(report.sampleSize).toBe(1)
    expect(report.counts[0]).toEqual({ reason: 'price', count: 1 })
  })
})

describe('pause reads the row (PSB-001 to PSB-003)', () => {
  it('counts whole periods forward from the row renewal date and states the resume date', () => {
    const row = monthly()
    const now = '2026-01-20T00:00:00.000Z'
    const decision = decidePause(
      pauseInput(row, {
        actorIsOwner: true,
        reauthenticated: true,
        periods: 2,
        providerSupportsPause: false,
      }),
    )
    expect(decision.allowed).toBe(true)
    if (!decision.allowed) return
    // Two months from the renewal date, not from today: the pause pushes the charge, it does not
    // shorten the period that is already paid for.
    expect(decision.resumeAt).toBe('2026-04-15T00:00:00.000Z')
    expect(decision.mechanism).toBe('app-skips-the-charge')
    expect(decision.onSilence).toBe('resume-on-the-date')

    const paused = applyPause(row, decision, { at: now })
    expect(paused.state).toBe('paused')
    expect(paused.pauseUntil).toBe(decision.resumeAt)
    expect(paused.renewalAt).toBe(decision.resumeAt)
    expect(renewsOn(paused)).toBeNull()
    expect(subscriptionLine(paused)).toEqual({
      key: 's6l.billing.pausedUntil',
      date: '2026-04-15',
    })
    // Paid-only writing stops, reading and exporting never do.
    expect(pausedAccess('paid-tier-write', decision.resumeAt).allowed).toBe(false)
    expect(pausedAccess('read', decision.resumeAt).allowed).toBe(true)
    expect(pausedAccess('export', decision.resumeAt).allowed).toBe(true)
  })

  it('refuses a second pause and a pause that is not one to three periods', () => {
    const row = monthly()
    const paused = { ...row, state: 'paused' as const, pauseUntil: '2026-04-15T00:00:00.000Z' }
    expect(
      decidePause(
        pauseInput(paused, {
          actorIsOwner: true,
          reauthenticated: true,
          periods: 1,
          providerSupportsPause: false,
        }),
      ).allowed,
    ).toBe(false)
    expect(
      decidePause(
        pauseInput(row, {
          actorIsOwner: true,
          reauthenticated: true,
          periods: 4,
          providerSupportsPause: false,
        }),
      ).allowed,
    ).toBe(false)
  })

  it('resumes early in one audited action, and the row charges from that moment', () => {
    const row = monthly()
    const paused = applyPause(
      row,
      decidePause(
        pauseInput(row, {
          actorIsOwner: true,
          reauthenticated: true,
          periods: 1,
          providerSupportsPause: false,
        }),
      ),
      { at: '2026-01-20T00:00:00.000Z' },
    )
    const now = '2026-02-01T00:00:00.000Z'
    const decision = decideResume({
      now,
      resumeAt: paused.pauseUntil ?? now,
      early: { actorIsOwner: true, reauthenticated: true },
    })
    expect(decision.resume).toBe(true)
    if (!decision.resume) return
    expect(decision.kind).toBe('early')
    const resumed = applyResume(paused, decision, { now })
    expect(resumed.state).toBe('active')
    expect(resumed.pauseUntil).toBeNull()
    expect(resumed.renewalAt).toBe(now)
  })

  it('keeps the provider-conditional surface honest: it offers nothing when the provider cannot pause', () => {
    // The row path uses `pause.ts`, which skips the charge itself. `pause-subscription.ts` is the
    // SPA-001 surface, and it still refuses to pretend when the provider has no pause at all.
    expect(pauseOffer({ providerSupportsPause: false }).offerControl).toBe(false)
  })
})

describe('the two reminder modules read the row (TRI-003, RNM-001 to RNM-003)', () => {
  it('sends the renewal reminder once, inside the stated window, and not after the charge', () => {
    const row = monthly()
    expect(planReminder(renewalState(row), '2026-02-01T00:00:00.000Z').action).toBe('wait')
    expect(planReminder(renewalState(row), '2026-02-08T00:00:00.000Z').action).toBe('send-now')
    expect(planReminder(renewalState(row), '2026-02-15T00:00:00.000Z').action).toBe('too-late')
    expect(
      renewalReminder({ ...row, lastRemindedFor: row.renewalAt }, '2026-02-08T00:00:00.000Z')
        .action,
    ).toBe('already-sent')
  })

  it('suppresses the renewal reminder for a cancelled, paused or trial subscription', () => {
    const row = monthly()
    expect(renewalState({ ...row, cancelAtPeriodEnd: true }).suppressed).toBe('cancelled')
    expect(renewalState({ ...row, state: 'paused' }).suppressed).toBe('paused')
    expect(renewalState({ ...row, state: 'trialing' }).suppressed).toBe('trial')
    expect(
      planReminder(renewalState({ ...row, cancelAtPeriodEnd: true }), '2026-02-08T00:00:00.000Z')
        .action,
    ).toBe('suppressed')
  })

  it('gives a trial exactly two mails, counted from the row trial window', () => {
    const trial: SubscriptionRow = {
      ...monthly(),
      state: 'trialing',
      trialStartedAt: '2026-01-15T00:00:00.000Z',
      trialEndsAt: '2026-01-29T00:00:00.000Z',
    }
    expect(trialState(trial).endsAt).toBe('2026-01-29T00:00:00.000Z')
    expect(nextTrialReminder(trialState(trial), '2026-01-18T00:00:00.000Z').send).toBe(false)
    const midway = nextTrialReminder(trialState(trial), '2026-01-22T00:00:00.000Z')
    expect(midway).toMatchObject({ send: true, kind: 'midway' })
    const second = nextTrialReminder(
      { ...trialState(trial), sent: ['midway'] },
      '2026-01-27T00:00:00.000Z',
    )
    expect(second).toMatchObject({ send: true, kind: 'before-end' })
    // Both sent: nothing more, and a subscribed trial sends nothing at all.
    expect(
      nextTrialReminder(
        { ...trialState(trial), sent: ['midway', 'before-end'] },
        '2026-01-28T00:00:00.000Z',
      ).send,
    ).toBe(false)
    expect(trialReminder({ ...trial, state: 'active' }, '2026-01-22T00:00:00.000Z')).toMatchObject({
      send: false,
    })
  })
})

describe('the period switch reads the row (BPR-001 to BPR-003)', () => {
  it('says the price book is absent rather than inventing a price (PLN-005)', () => {
    const row = monthly()
    expect(
      periodSwitchRequest(row, {
        actorRole: 'owner',
        actorId: 'm-1',
        actorIsBillingContact: true,
        to: 'annual',
        price: null,
      }),
    ).toEqual({ ok: false, reason: 'price_book_absent' })
  })

  it('runs the switch module when the provider path supplies the price and the proration', () => {
    const row = monthly()
    const request = periodSwitchRequest(row, {
      actorRole: 'owner',
      actorId: 'm-1',
      actorIsBillingContact: true,
      to: 'annual',
      price: {
        newAmountMinor: 12000,
        currency: 'USD',
        proration: { creditMinor: 900, chargeMinor: 12000, annualRemainderNote: null },
      },
    })
    expect(request.ok).toBe(true)
    if (!request.ok || !request.decision.ok) return
    expect(request.decision.panel.from).toBe('monthly')
    expect(request.decision.panel.newPeriodStartsOn).toBe(row.periodEnd)
    expect(request.decision.panel.lines.length).toBe(2)
    expect(request.decision.panel.recomputesProration).toBe(false)
  })
})

describe('the row settles itself and says what is next (SUB-1)', () => {
  it('reads a cancelled period that has ended as ended, without a job', () => {
    const row = { ...monthly(), cancelAtPeriodEnd: true, cancelledAt: '2026-01-20T00:00:00.000Z' }
    const settled = settleSubscription(row, '2026-02-16T00:00:00.000Z')
    expect(settled.state).toBe('ended')
    expect(settled.renewalAt).toBeNull()
    expect(subscriptionLine(settled)).toEqual({ key: 's6l.billing.endedOn', date: '2026-02-15' })
  })

  it('resumes a pause whose date arrived, charging from that date', () => {
    const paused: SubscriptionRow = {
      ...monthly(),
      state: 'paused',
      pauseUntil: '2026-04-15T00:00:00.000Z',
      renewalAt: '2026-04-15T00:00:00.000Z',
    }
    const settled = settleSubscription(paused, '2026-04-16T00:00:00.000Z')
    expect(settled.state).toBe('active')
    expect(settled.pauseUntil).toBeNull()
    expect(settled.renewalAt).toBe('2026-04-15T00:00:00.000Z')
  })

  it('owes one notice at a time: the trial mail, the resume notice, the renewal, then the end', () => {
    const trial: SubscriptionRow = {
      ...monthly(),
      state: 'trialing',
      trialStartedAt: '2026-01-15T00:00:00.000Z',
      trialEndsAt: '2026-01-29T00:00:00.000Z',
    }
    expect(subscriptionNotice(trial, '2026-01-22T00:00:00.000Z')).toMatchObject({
      kind: 'trial-midway',
    })
    expect(subscriptionNotice(monthly(), '2026-02-10T00:00:00.000Z')).toMatchObject({
      kind: 'renewal',
      date: '2026-02-15',
    })
    const paused: SubscriptionRow = {
      ...monthly(),
      state: 'paused',
      pauseUntil: '2026-03-01T00:00:00.000Z',
      renewalAt: '2026-03-01T00:00:00.000Z',
    }
    expect(subscriptionNotice(paused, '2026-02-27T00:00:00.000Z')).toMatchObject({
      kind: 'resume',
    })
    expect(
      subscriptionNotice(
        { ...paused, resumeNoticedAt: '2026-02-27T00:00:00.000Z' },
        '2026-02-28T00:00:00.000Z',
      ),
    ).toBeNull()
    const cancelled = { ...monthly(), cancelAtPeriodEnd: true }
    expect(subscriptionNotice(cancelled, '2026-02-16T00:00:00.000Z')).toMatchObject({
      kind: 'period-ended',
    })
  })

  it('summarises the row for the screen: the line, the days left, and the paid terms', () => {
    const row = monthly()
    const summary = subscriptionSummary(row, {
      now: '2026-02-01T00:00:00.000Z',
      actorIsOwner: true,
      reauthenticated: true,
      periods: 1,
      providerSupportsPause: false,
    })
    expect(summary.state).toBe('active')
    expect(summary.line).toEqual({ key: 's6l.billing.renewsOn', date: '2026-02-15' })
    expect(summary.daysLeft).toBe(14)
    expect(summary.paidFeaturesActive).toBe(true)
    expect(summary.renewalPaused).toBe(false)
    expect(summary.pause.allowed).toBe(true)
  })
})
