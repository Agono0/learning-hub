/**
 * The billing screen's states (spec 15, BIL-001, IVL-003, BIL-003).
 *
 * The route tests prove the payloads; this proves the page reads them into something a person can
 * act on: a caller who may not read the bill is told why instead of shown an empty table, a workspace
 * with no invoice says so and states the currency, timezone and plan it is billing in, and once an
 * invoice exists the settings page explains the read-only currency where the field is, not in a
 * footnote.
 */
import React from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen, waitFor } from '@testing-library/react'

const apiGet = vi.fn(async (_path: string, _query?: unknown) => ({}) as Record<string, unknown>)
const apiSend = vi.fn(async (_path: string, _method: string, _body?: unknown) => ({}))

vi.mock('../../src/lib/transport', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../src/lib/transport')>()
  return {
    ...actual,
    apiGet: (...args: unknown[]) => apiGet(...(args as [string, unknown])),
    apiSend: (...args: unknown[]) => apiSend(...(args as [string, string, unknown])),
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
import { BillingSettings } from '../../src/components/BillingSettings'

const WORKSPACE = 'ws-billing-1'

const summaryBase = {
  workspaceId: WORKSPACE,
  year: 2026,
  role: 'owner',
  canRead: true,
  plan: 'free',
  currency: 'EGP',
  timeZone: 'Africa/Cairo',
  seats: { used: 3, limit: 5 },
  counts: { invoices: 0, paid: 0, due: 0, overdue: 0 },
  nextDueOn: null,
  recordOnly: true,
  summary: {
    ok: true,
    year: 2026,
    subtotals: [],
    splitByCurrency: false,
    emptyLine: 'No invoices were issued in 2026.',
  },
  corrections: [],
}

beforeEach(() => {
  cleanup()
  apiGet.mockReset()
  apiSend.mockReset()
  window.localStorage.setItem('pages-active-workspace', WORKSPACE)
})

describe('the billing screen', () => {
  it('tells a member who may not read the bill why, instead of showing an empty table', async () => {
    apiGet.mockResolvedValue({ ...summaryBase, role: 'member', canRead: false })
    render(<BillingScreen />)

    await waitFor(() =>
      expect(
        screen.getByText('The billing screen is for the workspace owner and the billing contacts.'),
      ).toBeTruthy(),
    )
    expect(screen.queryByRole('table')).toBeNull()
    // It never asks for the list when the summary says the caller may not read it.
    expect(
      apiGet.mock.calls.every(([path]) => !String(path).includes('/api/billing/invoices')),
    ).toBe(true)
  })

  it('says a workspace has no invoice yet, and states what it bills in', async () => {
    // The records panel has its own read, and it answers on this mount too. It used to be handed
    // summaryBase by this stub, which is not a records snapshot, so the panel was in its failed
    // state here and nothing noticed. A read that succeeds and holds no records is the third state:
    // it is neither a failure nor something to hide, so this stub answers it properly and the
    // assertion at the end proves the failure Callout is not what a person sees (#2688).
    apiGet.mockImplementation(async (path: string) => {
      const url = String(path)
      if (url.includes('/api/billing/records'))
        return {
          canWrite: true,
          currency: 'EGP',
          number: { number: 'INV-0001' },
          identity: { seller: { ok: true, line: null, missing: [] }, buyer: 'Buyer' },
          retention: { line: { key: 'billing.records.retention' }, kept: [] },
          method: { present: false, line: { key: 'billing.records.method' } },
          mail: { replyTo: null, replyProblem: null, languageNote: '' },
          delivery: { rows: [] },
          archivePresets: [],
          records: [],
          exemptionStates: [],
          correctionReasons: [],
        }
      if (url.includes('/api/billing/invoices'))
        return { rows: [], totalCount: 0, page: 1, pageCount: 1, timeZone: 'Africa/Cairo' }
      return summaryBase
    })
    render(<BillingScreen />)

    await waitFor(() => expect(screen.getByText('No invoice has been recorded yet')).toBeTruthy())
    // The records read succeeded and holds nothing: that is not a failure, so no failure line.
    expect(screen.queryByText('The billing records could not be loaded.')).toBeNull()
    expect(screen.getByText('EGP')).toBeTruthy()
    expect(screen.getByText('Africa/Cairo')).toBeTruthy()
    expect(screen.getByText('Free')).toBeTruthy()
    expect(screen.getByText('3 of 5')).toBeTruthy()
    expect(
      screen.getByText(
        'These are records. Nothing on this screen charges a card, starts a payment or stores card details.',
      ),
    ).toBeTruthy()
  })

  it('does not say there is no invoice when the records read failed (#2688)', async () => {
    apiGet.mockImplementation(async (path: string) => {
      const url = String(path)
      if (url.includes('/api/billing/records')) throw new Error('offline')
      if (url.includes('/api/billing/invoices'))
        return { rows: [], totalCount: 0, page: 1, pageCount: 1, timeZone: 'Africa/Cairo' }
      return summaryBase
    })
    render(<BillingScreen />)

    await waitFor(() =>
      expect(screen.getByText('The billing records could not be loaded.')).toBeTruthy(),
    )
    // A failed read is not an empty read: the confident empty prose must not sit above the failure.
    expect(screen.queryByText('No invoice has been recorded yet')).toBeNull()
  })

  it('shows a failed read with a retry rather than an empty list', async () => {
    apiGet.mockRejectedValue(new Error('offline'))
    render(<BillingScreen />)
    await waitFor(() =>
      expect(screen.getByText('The billing records could not be loaded.')).toBeTruthy(),
    )
    expect(screen.getByText('Try again')).toBeTruthy()
  })
})

describe('the billing settings section', () => {
  it('explains the read-only currency where the field is, once an invoice exists', async () => {
    apiGet.mockResolvedValue({
      workspaceId: WORKSPACE,
      currency: 'EGP',
      timeZone: 'Africa/Cairo',
      currencyEditable: false,
      invoiceCount: 2,
    })
    render(<BillingSettings />)

    await waitFor(() =>
      expect(
        screen.getByText(
          'An invoice already exists, so the currency changes through support: a converted total is not the same total.',
        ),
      ).toBeTruthy(),
    )
    const currency = screen.getByLabelText('Billing currency') as HTMLInputElement
    expect(currency.disabled).toBe(true)
    expect(currency.value).toBe('EGP')
    // The timezone stays editable, with its own line about what it moves.
    const timezone = screen.getByLabelText('Billing timezone') as HTMLInputElement
    expect(timezone.disabled).toBe(false)
  })

  it('lets the currency be set while no invoice exists', async () => {
    apiGet.mockResolvedValue({
      workspaceId: WORKSPACE,
      currency: 'USD',
      timeZone: 'UTC',
      currencyEditable: true,
      invoiceCount: 0,
    })
    render(<BillingSettings />)

    await waitFor(() => expect(screen.getByLabelText('Billing currency')).toBeTruthy())
    const currency = screen.getByLabelText('Billing currency') as HTMLInputElement
    expect(currency.disabled).toBe(false)
    expect(screen.queryByText(/changes through support/)).toBeNull()
  })
})
