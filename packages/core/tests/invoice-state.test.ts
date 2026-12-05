import { describe, expect, it } from 'vitest'
import {
  OVERDUE_BOUNDARY_LINE,
  overdueNotice,
  overdueNoticeText,
  paymentState,
} from '../src/billing/invoice-state'

const facts = { dueAt: '2026-03-10T21:30:00Z', paidAt: null, timeZone: 'Africa/Cairo' }

describe('payment state (IDO-001)', () => {
  it('is due through the end of the due date in the billing timezone', () => {
    // 21:30Z on the 10th is 23:30 in Cairo (UTC+2): still the 10th there.
    expect(paymentState(facts, '2026-03-10T21:45:00Z').state).toBe('due')
    // 22:30Z is 00:30 on the 11th in Cairo.
    expect(paymentState(facts, '2026-03-10T22:30:00Z')).toMatchObject({
      state: 'overdue',
      daysOverdue: 1,
      words: 'Overdue by 1 day',
    })
  })
  it('counts days in words and derives paid from the provider fact only', () => {
    expect(paymentState(facts, '2026-03-14T10:00:00Z').words).toBe('Overdue by 4 days')
    expect(
      paymentState({ ...facts, paidAt: '2026-03-12T00:00:00Z' }, '2026-03-14T10:00:00Z'),
    ).toEqual({
      state: 'paid',
      daysOverdue: 0,
      words: 'Paid',
    })
  })
})

describe('overdue notice (IDO-002)', () => {
  it('sends once, to the billing contact, only while overdue', () => {
    const over = paymentState(facts, '2026-03-14T10:00:00Z')
    expect(overdueNotice(over, null)).toEqual({ send: true, audience: 'billing-contact' })
    expect(overdueNotice(over, '2026-03-12T00:00:00Z').send).toBe(false)
    expect(overdueNotice(paymentState(facts, '2026-03-09T10:00:00Z'), null).send).toBe(false)
  })
  it('sends nothing after payment', () => {
    const paid = paymentState({ ...facts, paidAt: '2026-03-15T00:00:00Z' }, '2026-03-16T00:00:00Z')
    expect(overdueNotice(paid, '2026-03-12T00:00:00Z')).toMatchObject({ send: false })
  })
  it('names the invoice, the amount, the days and the no-lockout rule', () => {
    const text = overdueNoticeText({
      invoiceNumber: 'INV-7',
      amount: 'USD 12.00',
      daysOverdue: 4,
      paymentUrl: 'https://pay.example/inv7',
    })
    for (const part of [
      'INV-7',
      'USD 12.00',
      '4 days',
      'https://pay.example/inv7',
      OVERDUE_BOUNDARY_LINE,
    ]) {
      expect(text).toContain(part)
    }
  })
})
