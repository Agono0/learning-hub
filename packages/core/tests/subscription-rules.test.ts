import { describe, expect, it } from 'vitest'
import {
  CANCEL_NEVER_HAPPENS,
  RESUBSCRIBE_STATEMENT,
  decideCancel,
  decideUncancel,
  paidFeaturesActive,
} from '../src/billing/cancellation'
import {
  addPeriods,
  decidePause,
  decideResume,
  pausedAccess,
  resumeNoticeDue,
} from '../src/billing/pause'
import { capAlerts, capView, decideCapChange, pausedByCap } from '../src/billing/spending-cap'
import { creditApplication, creditBalanceView, ledgerRows } from '../src/billing/credit-application'

const owner = { actorIsOwner: true, reauthenticated: true }

describe('cancelling (CNL-001 to CNL-003)', () => {
  const base = {
    ...owner,
    periodEndsAt: '2026-08-01T00:00:00.000Z',
    now: '2026-07-10T00:00:00.000Z',
    alreadyCancelled: false,
    pendingPlanChange: null,
  }
  it('takes effect at the period end and names the consequences, with no survey or chain', () => {
    const d = decideCancel(base)
    expect(d).toMatchObject({ allowed: true, effectiveAt: base.periodEndsAt })
    if (d.allowed) {
      expect(d.confirm.neverHappens).toEqual(CANCEL_NEVER_HAPPENS)
      expect(d.confirm).toMatchObject({
        requiresSurvey: false,
        extraConfirmSteps: 0,
        endsAt: base.periodEndsAt,
      })
    }
  })
  it('states what happens to a pending plan change', () => {
    const d = decideCancel({ ...base, pendingPlanChange: 'Pro to Team' })
    expect(d.allowed && d.confirm.pendingChangeNote).toMatch(/Pro to Team/)
  })
  it('is owner-only, re-authenticated, once, and only inside the paid period', () => {
    expect(decideCancel({ ...base, actorIsOwner: false }).allowed).toBe(false)
    expect(decideCancel({ ...base, reauthenticated: false }).allowed).toBe(false)
    expect(decideCancel({ ...base, alreadyCancelled: true }).allowed).toBe(false)
    expect(decideCancel({ ...base, now: '2026-08-02T00:00:00.000Z' }).allowed).toBe(false)
  })
  it('keeps paid features to the stated end', () => {
    expect(paidFeaturesActive('2026-07-31T23:59:00.000Z', base.periodEndsAt)).toBe(true)
    expect(paidFeaturesActive(base.periodEndsAt, base.periodEndsAt)).toBe(false)
  })
  it('uncancels in one action until the end, restoring ordinary renewal', () => {
    const u = {
      ...owner,
      cancelled: true,
      periodEndsAt: base.periodEndsAt,
      now: base.now,
      paymentMethodStillValid: true,
    }
    expect(decideUncancel(u)).toEqual({
      allowed: true,
      restores: 'ordinary-renewal',
      asksForPaymentMethod: false,
      changesTerms: false,
    })
    expect(decideUncancel({ ...u, now: '2026-08-02T00:00:00.000Z' }).allowed).toBe(false)
    expect(decideUncancel({ ...u, cancelled: false }).allowed).toBe(false)
    expect(RESUBSCRIBE_STATEMENT).toMatch(/current terms/)
  })
})

describe('pausing (PSB-001 to PSB-003)', () => {
  const base = {
    ...owner,
    nextChargeAt: '2026-01-31T00:00:00.000Z',
    period: 'month' as const,
    periods: 1,
    alreadyPaused: false,
    providerSupportsPause: true,
  }
  it('computes the resume date before the confirm, clamping month ends', () => {
    expect(addPeriods('2026-01-31T00:00:00.000Z', 'month', 1)).toBe('2026-02-28T00:00:00.000Z')
    expect(addPeriods('2026-03-15T00:00:00.000Z', 'year', 1)).toBe('2027-03-15T00:00:00.000Z')
    const d = decidePause({ ...base, periods: 3 })
    expect(d).toMatchObject({
      allowed: true,
      resumeAt: '2026-04-30T00:00:00.000Z',
      mechanism: 'provider-suspends-collection',
      onSilence: 'resume-on-the-date',
    })
  })
  it('states the app-side mechanism when the provider cannot pause', () => {
    const d = decidePause({ ...base, providerSupportsPause: false })
    expect(d.allowed && d.mechanism).toBe('app-skips-the-charge')
    expect(d.allowed && d.mechanismNote).toMatch(/our own scheduling/)
  })
  it('refuses a stacked pause, a bad length and a non-owner', () => {
    expect(decidePause({ ...base, alreadyPaused: true })).toMatchObject({ allowed: false })
    expect(decidePause({ ...base, periods: 4 }).allowed).toBe(false)
    expect(decidePause({ ...base, periods: 0 }).allowed).toBe(false)
    expect(decidePause({ ...base, actorIsOwner: false }).allowed).toBe(false)
    expect(decidePause({ ...base, reauthenticated: false }).allowed).toBe(false)
  })
  it('keeps reading, exporting, free writes and read jobs, and stops paid writes and costly jobs', () => {
    const at = '2026-04-30T00:00:00.000Z'
    for (const a of ['read', 'export', 'free-tier-write', 'job-reads-only'] as const)
      expect(pausedAccess(a, at).allowed).toBe(true)
    for (const a of ['paid-tier-write', 'job-costs-money'] as const) {
      const r = pausedAccess(a, at)
      expect(r.allowed).toBe(false)
      expect(r.banner).toBe('This workspace is paused until 2026-04-30.')
      expect(r.banner).not.toMatch(/\$|price|charge|money/i)
    }
  })
  it('resumes on the date without extending, or early in one audited action', () => {
    const resumeAt = '2026-04-30T00:00:00.000Z'
    expect(decideResume({ now: '2026-04-29T00:00:00.000Z', resumeAt }).resume).toBe(false)
    expect(decideResume({ now: resumeAt, resumeAt })).toMatchObject({
      resume: true,
      kind: 'on-the-date',
      chargesFrom: resumeAt,
    })
    expect(decideResume({ now: '2026-03-01T00:00:00.000Z', resumeAt, early: owner })).toMatchObject(
      { resume: true, kind: 'early', chargesFrom: '2026-03-01T00:00:00.000Z', audited: true },
    )
    expect(
      decideResume({
        now: '2026-03-01T00:00:00.000Z',
        resumeAt,
        early: { actorIsOwner: false, reauthenticated: true },
      }).resume,
    ).toBe(false)
  })
  it('sends the advance notice once, before the date', () => {
    const r = '2026-04-30T00:00:00.000Z'
    expect(
      resumeNoticeDue({
        now: '2026-04-25T00:00:00.000Z',
        resumeAt: r,
        noticeDays: 7,
        alreadyNoticed: false,
      }),
    ).toBe(true)
    expect(
      resumeNoticeDue({
        now: '2026-04-25T00:00:00.000Z',
        resumeAt: r,
        noticeDays: 7,
        alreadyNoticed: true,
      }),
    ).toBe(false)
    expect(
      resumeNoticeDue({
        now: '2026-04-01T00:00:00.000Z',
        resumeAt: r,
        noticeDays: 7,
        alreadyNoticed: false,
      }),
    ).toBe(false)
  })
})

describe('the spending cap (SCP-001 to SCP-003)', () => {
  const cap = { capMinor: 10_000, currency: 'USD' }
  it('audits set, raise, lower and remove, owner-only, and asks on a currency change', () => {
    const next = (c: number | null, currency = 'USD') =>
      decideCapChange(cap, { capMinor: c, currency }, owner)
    expect(
      decideCapChange(
        { capMinor: null, currency: 'USD' },
        { capMinor: 500, currency: 'USD' },
        owner,
      ),
    ).toEqual({ ok: true, action: 'set', auditEntry: true })
    expect(next(20_000)).toMatchObject({ action: 'raised' })
    expect(next(5_000)).toMatchObject({ action: 'lowered' })
    expect(next(null)).toMatchObject({ action: 'removed', auditEntry: true })
    expect(next(10_000)).toMatchObject({ action: 'unchanged', auditEntry: false })
    expect(next(10_000, 'EUR').ok).toBe(false)
    expect(
      decideCapChange(
        cap,
        { capMinor: 1, currency: 'USD' },
        { actorIsOwner: false, reauthenticated: true },
      ).ok,
    ).toBe(false)
    expect(next(-5).ok).toBe(false)
  })
  it('tells each threshold once per period, to the billing contact', () => {
    expect(capAlerts(cap, 4_999, { toldThisPeriod: [], ceilingTold: false }).newThresholds).toEqual(
      [],
    )
    expect(capAlerts(cap, 5_000, { toldThisPeriod: [], ceilingTold: false }).newThresholds).toEqual(
      [0.5],
    )
    expect(
      capAlerts(cap, 5_200, { toldThisPeriod: [0.5], ceilingTold: false }).newThresholds,
    ).toEqual([])
    expect(capAlerts(cap, 9_100, { toldThisPeriod: [0.5], ceilingTold: false })).toMatchObject({
      newThresholds: [0.9],
      audience: 'billing-contact',
    })
  })
  it('sends the ceiling message once, distinct from the thresholds', () => {
    expect(
      capAlerts(cap, 10_000, { toldThisPeriod: [0.5, 0.9], ceilingTold: false }),
    ).toMatchObject({ ceilingNow: true, newThresholds: [] })
    expect(
      capAlerts(cap, 12_000, { toldThisPeriod: [0.5, 0.9], ceilingTold: true }).ceilingNow,
    ).toBe(false)
    expect(
      capAlerts({ capMinor: null, currency: 'USD' }, 99_999, {
        toldThisPeriod: [],
        ceilingTold: false,
      }).ceilingNow,
    ).toBe(false)
  })
  it('pauses only variable-charge features until the period end, and lifts on raise', () => {
    const view = capView({
      cap,
      spentMinor: 10_000,
      periodEndsAt: '2026-08-01T00:00:00.000Z',
      hasVariableCharges: true,
    })
    expect(view).toEqual({ visible: true, paused: true, pausedUntil: '2026-08-01T00:00:00.000Z' })
    expect(pausedByCap({ generatesVariableCharges: true }, view)).toBe(true)
    expect(pausedByCap({ generatesVariableCharges: false }, view)).toBe(false)
    const raised = capView({
      cap: { capMinor: 20_000, currency: 'USD' },
      spentMinor: 10_000,
      periodEndsAt: '2026-08-01T00:00:00.000Z',
      hasVariableCharges: true,
    })
    expect(raised.paused).toBe(false)
  })
  it('shows nothing to a workspace with no variable charges', () => {
    expect(
      capView({
        cap,
        spentMinor: 0,
        periodEndsAt: '2026-08-01T00:00:00.000Z',
        hasVariableCharges: false,
      }),
    ).toEqual({ visible: false, paused: false, pausedUntil: null })
  })
})

describe('credit balance and application (CRB-001, CRB-002)', () => {
  it('shows gross, credit and net, and the three ledger rows', () => {
    const a = creditApplication({ grossMinor: 5000, appliedMinor: 2000, balanceBeforeMinor: 3000 })
    expect(a).toEqual({
      grossMinor: 5000,
      creditAppliedMinor: 2000,
      netDueMinor: 3000,
      fullyCovered: false,
      remainingBalanceMinor: 1000,
    })
    expect(ledgerRows(a)).toEqual([
      { kind: 'charge', amountMinor: 5000 },
      { kind: 'credit-application', amountMinor: -2000 },
      { kind: 'payment', amountMinor: -3000 },
    ])
  })
  it('keeps a fully covered invoice real with net due zero and no payment row', () => {
    const a = creditApplication({ grossMinor: 5000, appliedMinor: 5000, balanceBeforeMinor: 8000 })
    expect(a).toMatchObject({ netDueMinor: 0, fullyCovered: true, remainingBalanceMinor: 3000 })
    expect(ledgerRows(a).map((r) => r.kind)).toEqual(['charge', 'credit-application'])
  })
  it('refuses figures that do not add up instead of repairing them', () => {
    expect(() =>
      creditApplication({ grossMinor: 100, appliedMinor: 200, balanceBeforeMinor: 500 }),
    ).toThrow(RangeError)
    expect(() =>
      creditApplication({ grossMinor: 500, appliedMinor: 300, balanceBeforeMinor: 100 }),
    ).toThrow(RangeError)
    expect(() =>
      creditApplication({ grossMinor: 1.5, appliedMinor: 0, balanceBeforeMinor: 0 }),
    ).toThrow(RangeError)
  })
  it('shows the balance read-only with its sources and a plain zero', () => {
    const v = creditBalanceView({ balanceMinor: 0, fetchedAt: '2026-01-01T00:00:00Z', sources: [] })
    expect(v).toMatchObject({ editable: false, zeroLine: '0.00, no held credit' })
    const w = creditBalanceView({
      balanceMinor: 700,
      fetchedAt: '2026-01-01T00:00:00Z',
      sources: [{ kind: 'credit-note', at: 'x', amountMinor: 700 }],
    })
    expect(w.zeroLine).toBeNull()
  })
})
