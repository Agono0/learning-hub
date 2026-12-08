import { describe, expect, it } from 'vitest'
import {
  decideMarkSettled,
  decideUnmark,
  reconciliationNote,
  SETTLEMENT_METHODS,
} from '../src/billing/settle-by-hand'
import {
  erasureGap,
  formatInvoiceNumber,
  issueYear,
  nextSequence,
  parseInvoiceNumber,
  unexplainedGaps,
  validPrefix,
} from '../src/billing/invoice-numbering'
import { decideVoid } from '../src/billing/void-invoice'
import { renderMessage } from '../src/i18n/message'
import { en as billingEn } from '../src/i18n/catalogs/lanes/l20-billing'
import {
  carriedToNextInvoice,
  decideOneOffAct,
  isOneOff,
  makeOneOffLine,
  oneOffTotalMinor,
  recurringTotalMinor,
  type InvoiceLine,
} from '../src/billing/one-off-charge'

describe('marking settled by hand (MKP-001 to MKP-003)', () => {
  const base = {
    actorIsOwner: true,
    reauthenticated: true,
    invoice: { payState: 'unpaid' as const, paidByProvider: false },
    method: 'bank-transfer',
    settledOn: '2026-06-10',
    now: '2026-06-12T09:00:00.000Z',
  }
  it('records the method and date, ends overdue counting, and moves nothing else', () => {
    const d = decideMarkSettled(base)
    expect(d).toMatchObject({
      ok: true,
      newState: 'hand-settled',
      overdueEndsOn: '2026-06-10',
      audit: { method: 'bank-transfer', settledOn: '2026-06-10' },
      ledgerRow: { kind: 'settlement', method: 'bank-transfer' },
      providerTold: false,
      touchesSubscription: false,
      documentChanged: false,
      retractionMail: false,
    })
  })
  it('is owner-only, re-authenticated, unpaid-only and needs a stated method and date', () => {
    expect(decideMarkSettled({ ...base, actorIsOwner: false }).ok).toBe(false)
    expect(decideMarkSettled({ ...base, reauthenticated: false }).ok).toBe(false)
    expect(
      decideMarkSettled({ ...base, invoice: { payState: 'paid', paidByProvider: true } }).ok,
    ).toBe(false)
    // Credit covering the invoice in full means nothing is due, so the refusal says that rather
    // than naming a state back at the owner (#8083).
    const covered = decideMarkSettled({
      ...base,
      invoice: { payState: 'credited-zero', paidByProvider: false },
    })
    expect(covered.ok).toBe(false)
    expect(covered.ok ? '' : covered.reason).toMatch(/credit covers this invoice in full/)
    expect(decideMarkSettled({ ...base, method: 'ioy' }).ok).toBe(false)
    expect(decideMarkSettled({ ...base, settledOn: '10/06/2026' }).ok).toBe(false)
    expect(decideMarkSettled({ ...base, settledOn: '2026-06-20' }).ok).toBe(false)
    expect(SETTLEMENT_METHODS).toContain('cash')
  })
  it('states a reconciliation note when the provider also reports it paid', () => {
    expect(reconciliationNote({ handSettled: true, providerPaid: true })).toMatch(/refund question/)
    expect(reconciliationNote({ handSettled: true, providerPaid: false })).toBeNull()
  })
  it('unmarks with a reason, appends a reversal and keeps both events', () => {
    expect(
      decideUnmark({
        actorIsOwner: true,
        reauthenticated: true,
        payState: 'hand-settled',
        reason: 'wrong invoice',
      }),
    ).toEqual({
      ok: true,
      audit: { reason: 'wrong invoice' },
      ledgerRow: { kind: 'settlement-reversal' },
      keepsBothEvents: true,
      stateDerivesFromFacts: true,
    })
    expect(
      decideUnmark({
        actorIsOwner: true,
        reauthenticated: true,
        payState: 'hand-settled',
        reason: ' ',
      }).ok,
    ).toBe(false)
    expect(
      decideUnmark({ actorIsOwner: true, reauthenticated: true, payState: 'paid', reason: 'x' }).ok,
    ).toBe(false)
    expect(
      decideUnmark({
        actorIsOwner: false,
        reauthenticated: true,
        payState: 'hand-settled',
        reason: 'x',
      }).ok,
    ).toBe(false)
  })
})

describe('invoice numbering (NUM-001 to NUM-003)', () => {
  it('formats prefix, year and a padded sequence, and parses it back', () => {
    expect(formatInvoiceNumber({ prefix: 'INV', year: 2026, sequence: 41 })).toBe('INV-2026-000041')
    expect(parseInvoiceNumber('INV-2026-000041')).toEqual({
      prefix: 'INV',
      year: 2026,
      sequence: 41,
    })
    expect(parseInvoiceNumber('inv-2026-1')).toBeNull()
  })
  it('grows past the padding without re-padding earlier numbers', () => {
    expect(formatInvoiceNumber({ prefix: 'INV', year: 2026, sequence: 1_234_567 })).toBe(
      'INV-2026-1234567',
    )
    expect(
      parseInvoiceNumber(formatInvoiceNumber({ prefix: 'INV', year: 2026, sequence: 1_234_567 }))!
        .sequence,
    ).toBe(1_234_567)
  })
  it('rejects a clever prefix and a bad sequence', () => {
    expect(validPrefix('INV')).toBe(true)
    expect(validPrefix('inv')).toBe(false)
    expect(validPrefix('A')).toBe(false)
    expect(() => formatInvoiceNumber({ prefix: 'INV', year: 2026, sequence: 0 })).toThrow(
      RangeError,
    )
    expect(() => nextSequence(-1)).toThrow(RangeError)
  })
  it('takes the year in the billing timezone, not the server one', () => {
    // 23:30 UTC on 31 December is already 1 January in Cairo (UTC+2).
    expect(issueYear('2026-12-31T23:30:00.000Z', 'UTC')).toBe(2026)
    expect(issueYear('2026-12-31T23:30:00.000Z', 'Africa/Cairo')).toBe(2027)
  })
  it('continues the sequence across the year and never reuses', () => {
    expect(nextSequence(41)).toBe(42)
    expect(formatInvoiceNumber({ prefix: 'INV', year: 2027, sequence: nextSequence(41) })).toBe(
      'INV-2027-000042',
    )
  })
  it('finds a silent hole and accepts an explained one', () => {
    expect(unexplainedGaps({ issued: [1, 2, 4], gaps: [] })).toEqual([3])
    expect(unexplainedGaps({ issued: [1, 2, 4], gaps: [{ sequence: 3 }] })).toEqual([])
    expect(unexplainedGaps({ issued: [], gaps: [] })).toEqual([])
    expect(erasureGap('INV-2026-000003', '2026-07-01')).toEqual({
      number: 'INV-2026-000003',
      recordedOn: '2026-07-01',
      reason: 'erasure',
      keepsContent: false,
    })
  })
})

// A refusal is a catalog message now, so the tests read the English sentence out of it.
const say = (r: { key: string } | string | false): string =>
  r === false
    ? ''
    : typeof r === 'string'
      ? r
      : renderMessage(r as never, (key, params) =>
          (billingEn[key as keyof typeof billingEn] ?? key).replace(/\{(\w+)\}/g, (_, n) =>
            String(params?.[n] ?? ''),
          ),
        )

describe('voiding an invoice (VOD-001 to VOD-003)', () => {
  const base = {
    actorIsOwner: true,
    reauthenticated: true,
    invoice: { number: 'INV-2026-000041', payState: 'unpaid' as const, hasAnySettlement: false },
    attemptInFlight: false,
    openRefundRequestId: null,
    reason: 'issued in error',
  }
  it('keeps the document marked VOID, consumes the number and tells the contact once', () => {
    const d = decideVoid(base)
    expect(d).toMatchObject({
      ok: true,
      documentKept: true,
      documentMark: 'VOID',
      numberConsumed: true,
      ledgerRow: { kind: 'void' },
      endsDunning: true,
      leavesOpenTotals: true,
    })
    expect(d.ok && d.mail.lines[0]).toContain('INV-2026-000041')
    expect(d.ok && d.mail.lines[1]).toMatch(/Nothing is owed/)
  })
  it('names the surviving invoice after a duplicate issue', () => {
    const d = decideVoid({ ...base, survivingInvoiceNumber: 'INV-2026-000040' })
    expect(d.ok && d.mail.lines.at(-1)).toMatch(/INV-2026-000040 is the one to use/)
  })
  it('refuses a paid or settled invoice with the refund path named', () => {
    const d = decideVoid({
      ...base,
      invoice: { ...base.invoice, payState: 'hand-settled', hasAnySettlement: true },
    })
    expect(say(d.ok === false && d.reason)).toMatch(/refund/)
    expect(decideVoid({ ...base, invoice: { ...base.invoice, payState: 'paid' } }).ok).toBe(false)
    expect(decideVoid({ ...base, invoice: { ...base.invoice, payState: 'void' } }).ok).toBe(false)
  })
  it('waits on an attempt in flight or an open refund request, and names which', () => {
    const a = decideVoid({ ...base, attemptInFlight: true })
    expect(say(a.ok === false && a.reason)).toMatch(/in flight/)
    const r = decideVoid({ ...base, openRefundRequestId: 'rf_9' })
    expect(say(r.ok === false && r.reason)).toMatch(/rf_9/)
  })
  it('needs a reason, an owner and a re-authentication', () => {
    expect(decideVoid({ ...base, reason: '  ' }).ok).toBe(false)
    expect(decideVoid({ ...base, actorIsOwner: false }).ok).toBe(false)
    expect(decideVoid({ ...base, reauthenticated: false }).ok).toBe(false)
  })
})

describe('one-off charges (OTC-001 to OTC-003)', () => {
  const monthly = (amountMinor: number): InvoiceLine => ({
    description: 'Pro plan',
    quantity: 1,
    unit: 'month',
    amountMinor,
    period: { start: '2026-06-01', end: '2026-07-01' },
  })
  it('marks a one-off where the period would be and keeps the ordinary line shape', () => {
    const l = makeOneOffLine({ description: ' Setup fee ', amountMinor: 15000 })
    expect(l).toEqual({
      description: 'Setup fee',
      quantity: 1,
      unit: 'once',
      amountMinor: 15000,
      period: 'one-time',
      quoteId: undefined,
    })
    expect(isOneOff(l)).toBe(true)
    expect(isOneOff(monthly(4800))).toBe(false)
    expect(() => makeOneOffLine({ description: 'x', amountMinor: 0 })).toThrow(RangeError)
  })
  it('keeps one-offs out of the recurring total and in their own', () => {
    const lines = [monthly(4800), makeOneOffLine({ description: 'Setup fee', amountMinor: 15000 })]
    expect(recurringTotalMinor(lines)).toBe(4800)
    expect(oneOffTotalMinor(lines)).toBe(15000)
    expect(carriedToNextInvoice(lines)).toEqual([monthly(4800)])
  })
  it('issues from a team-only act with a reason and a stated placement', () => {
    const ok = decideOneOffAct({
      actorIsTeam: true,
      workspaceId: 'w1',
      description: 'Setup fee',
      amountMinor: 15000,
      reason: 'onboarding',
      placement: 'own-invoice',
    })
    expect(ok).toMatchObject({
      ok: true,
      placement: 'own-invoice',
      appearsOnPreview: true,
      recurs: false,
      changesEntitlements: false,
    })
    expect(
      decideOneOffAct({
        actorIsTeam: false,
        workspaceId: 'w1',
        description: 'x',
        amountMinor: 1,
        reason: 'r',
        placement: 'own-invoice',
      }).ok,
    ).toBe(false)
    expect(
      decideOneOffAct({
        actorIsTeam: true,
        workspaceId: 'w1',
        description: 'x',
        amountMinor: 1,
        reason: 'r',
        placement: null,
      }).ok,
    ).toBe(false)
    expect(
      decideOneOffAct({
        actorIsTeam: true,
        workspaceId: 'w1',
        description: 'x',
        amountMinor: 1,
        reason: ' ',
        placement: 'own-invoice',
      }).ok,
    ).toBe(false)
  })
})
