/**
 * Bidi on the billing screen in Arabic (S40, from S10/S13).
 *
 * In an Arabic page a Latin run that sits next to terminal punctuation (a currency amount, a
 * correction line the core wrote in English, an error from the transport) is moved by the bidi
 * algorithm: the full stop or colon lands on the wrong side of it, and a Latin currency code
 * beside Arabic-Indic digits takes its side from the paragraph rather than from the number. The
 * translator isolates the values it interpolates; an amount is isolated by the billing formatter
 * itself, once, so the totals and the rows beside them cannot disagree. This test is the guard.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, waitFor } from '@testing-library/react'

const apiGet = vi.fn(async (_path: string, _query?: unknown) => ({}) as Record<string, unknown>)

vi.mock('../../src/lib/transport', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../src/lib/transport')>()
  return {
    ...actual,
    apiGet: (...args: unknown[]) => apiGet(...(args as [string, unknown])),
  }
})

// The screen navigates on a successful checkout; a DOM render has no app router, so it provides the
// one piece the component reaches for instead of dying on next/navigation's mount invariant.
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: () => {}, replace: () => {}, back: () => {}, refresh: () => {} }),
  usePathname: () => '/settings/billing',
  useSearchParams: () => new URLSearchParams(''),
}))

import { BillingScreen } from '../../src/components/BillingScreen'
import { formatAppNumber } from '../../src/lib/format'
import { ensureCatalog } from '@learning-hub/core/i18n/index'

const WORKSPACE = 'ws-billing-bidi'

const summary = {
  workspaceId: WORKSPACE,
  year: 2026,
  role: 'owner',
  canRead: true,
  plan: 'paid',
  currency: 'EGP',
  timeZone: 'Africa/Cairo',
  seats: { used: 3, limit: 5 },
  counts: { invoices: 1, paid: 0, due: 1, overdue: 0 },
  nextDueOn: null,
  recordOnly: true,
  summary: {
    ok: true,
    year: 2026,
    subtotals: [
      { currency: 'EGP', netMinor: 125_000, taxMinor: 17_500, grossMinor: 142_500, invoiceCount: 1 },
    ],
    splitByCurrency: false,
    emptyLine: null,
  },
  corrections: ['CN-2026-0002: credit note, shown with its effect on the totals'],
}

/**
 * One invoice, so the table is on screen: the totals and the row must format the same amount the
 * same way, and the row's date is where `day()` proves it reaches the table rather than being
 * imported and unused.
 */
const invoiceRow = {
  number: 'INV-2026-0104',
  issuedOn: '2026-11-05',
  status: 'open',
  buyerReference: null,
  amountMinor: 22_300,
  currency: 'EGP',
  dueOn: '2026-11-19',
  kind: 'invoice',
  disputeOpen: false,
  invoiceId: 'inv-1',
  handSettledOn: null,
  paymentState: { state: 'due', daysOverdue: 0 },
}

beforeEach(async () => {
  cleanup()
  apiGet.mockReset()
  window.localStorage.setItem('pages-active-workspace', WORKSPACE)
  window.localStorage.setItem('language.locale', JSON.stringify('ar'))
  await ensureCatalog('ar')
  apiGet.mockImplementation(async (path: string) =>
    String(path).includes('/api/billing/invoices')
      ? { rows: [invoiceRow], totalCount: 1, page: 1, pageCount: 1, timeZone: 'Africa/Cairo' }
      : summary,
  )
})

afterEach(() => {
  window.localStorage.removeItem('language.locale')
})

describe('the billing screen in Arabic', () => {
  it('gives every amount its own isolate and keys the correction line', async () => {
    // The route sends minor units and the screen formats them the way it formats an invoice row, so
    // the totals read in the reader's digits rather than in a string the server wrote. This test
    // guards the isolate, not the glyphs: the expected strings come from the same formatter.
    const net = formatAppNumber(1_250, { style: 'currency', currency: 'EGP' })
    const tax = formatAppNumber(175, { style: 'currency', currency: 'EGP' })
    const gross = formatAppNumber(1_425, { style: 'currency', currency: 'EGP' })

    const { container } = render(<BillingScreen />)
    await waitFor(() => expect(container.textContent).toContain(net))

    // FSI ... PDI around the whole amount, so the currency code's side of the number is decided by
    // the amount and never by the right-to-left paragraph it sits in.
    for (const amount of [net, tax, gross]) {
      expect(container.textContent).toContain(`\u2068${amount}\u2069`)
    }
    // The row's amount carries the same isolate as the totals: one formatter, both places, which is
    // what the "$US against US$" split was.
    const rowAmount = formatAppNumber(223, { style: 'currency', currency: 'EGP' })
    expect(container.textContent).toContain(`\u2068${rowAmount}\u2069`)
    // The row's issue date goes through day(), not the stored ISO: an Arabic month name is the
    // proof the formatter reaches the table, and the raw key appearing would mean it was imported
    // and unused.
    const issueDate = new Intl.DateTimeFormat('ar-u-nu-latn', {
      dateStyle: 'long',
      timeZone: 'UTC',
    }).format(new Date('2026-11-05'))
    expect(container.textContent).toContain(issueDate)
    expect(container.textContent).not.toContain('2026-11-05')
    // The correction is keyed Arabic, so it is page-direction text with the number isolated by
    // the translator, not an auto-direction island (which would take its direction from the
    // Latin number and read the Arabic sentence left to right).
    const li = [...container.querySelectorAll('li')].find((el) =>
      el.textContent?.includes('إشعار دائن'),
    )
    expect(li).toBeTruthy()
    expect(li?.textContent).toContain('\u2068CN-2026-0002\u2069')
    expect(li?.querySelector('bdi')).toBeNull()
  })
})
