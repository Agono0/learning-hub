import { describe, expect, it } from 'vitest'
import {
  REMINDER_EXIT_LINE,
  RENEWAL_REMINDER_DAYS,
  planReminder,
  reminderFromPreview,
  reminderMatchesPreview,
  type InvoicePreview,
} from '../src/billing/renewal-reminder'

const base = { renewalAt: '2026-06-30T00:00:00.000Z', suppressed: null, lastRemindedFor: null }

describe('scheduling (RNM-001)', () => {
  it('waits, then sends once a stated number of days before the charge', () => {
    expect(planReminder(base, '2026-06-01T00:00:00Z')).toMatchObject({
      action: 'wait',
      sendAt: '2026-06-23T00:00:00.000Z',
    })
    expect(RENEWAL_REMINDER_DAYS).toBe(7)
    expect(planReminder(base, '2026-06-24T00:00:00Z').action).toBe('send-now')
  })
  it('sends one per renewal and none after the charge', () => {
    expect(
      planReminder({ ...base, lastRemindedFor: base.renewalAt }, '2026-06-24T00:00:00Z').action,
    ).toBe('already-sent')
    expect(planReminder(base, '2026-07-01T00:00:00Z').action).toBe('too-late')
  })
  it('moves with the renewal date', () => {
    const moved = planReminder(
      { ...base, renewalAt: '2026-07-14T00:00:00.000Z' },
      '2026-06-24T00:00:00Z',
    )
    expect(moved).toMatchObject({ action: 'wait', sendAt: '2026-07-07T00:00:00.000Z' })
  })
  it('re-sends for a new renewal date even if an earlier one was reminded', () => {
    const s = {
      ...base,
      renewalAt: '2026-07-14T00:00:00.000Z',
      lastRemindedFor: '2026-06-30T00:00:00.000Z',
    }
    expect(planReminder(s, '2026-07-10T00:00:00Z').action).toBe('send-now')
  })
})

describe('suppression (RNM-003)', () => {
  it('sends nothing for cancelled, paused or trial and says so on the screen', () => {
    for (const reason of ['cancelled', 'paused', 'trial'] as const) {
      const p = planReminder({ ...base, suppressed: reason }, '2026-06-25T00:00:00Z')
      expect(p).toMatchObject({ action: 'suppressed', reason })
      expect(p.screenLine).toMatch(/No renewal reminder/)
    }
  })
})

describe('the mail (RNM-001 rules 2, 3, 5 and RNM-002)', () => {
  const preview: InvoicePreview = {
    amountMinor: 4800,
    currency: 'USD',
    chargeAt: '2026-06-30T00:00:00.000Z',
    workspaceName: 'Acme Lab',
    planName: 'Pro',
    seats: 8,
    offerEndsAtRenewal: true,
    pendingPlanChange: null,
  }
  it('carries amount, date, names, the exit, and says an offer ends', () => {
    const mail = reminderFromPreview(preview)
    expect(mail).toMatchObject({
      amountMinor: 4800,
      workspaceName: 'Acme Lab',
      planName: 'Pro',
      exit: REMINDER_EXIT_LINE,
    })
    expect(mail.notes.join(' ')).toMatch(/offer ends/)
  })
  it('names a pending plan change and refuses a stale mail', () => {
    expect(
      reminderFromPreview({ ...preview, pendingPlanChange: 'Pro to Team' }).notes.join(' '),
    ).toMatch(/Pro to Team/)
    const mail = reminderFromPreview(preview)
    expect(reminderMatchesPreview(mail, preview)).toBe(true)
    expect(reminderMatchesPreview(mail, { ...preview, seats: 5 })).toBe(false)
  })
})
