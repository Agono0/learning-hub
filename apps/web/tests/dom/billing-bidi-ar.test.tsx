/**
 * Bidi on the billing screen in Arabic (S40, from S10/S13).
 *
 * In an Arabic page a Latin run that sits next to terminal punctuation (a currency amount, a
 * correction line the core wrote in English, an error from the transport) is moved by the bidi
 * algorithm: the full stop or colon lands on the wrong side of it. The translator isolates the
 * values it interpolates; text that reaches the page outside `t()` has to carry its own isolate.
 * The three totals do, as a `<bdi dir="auto">` wrapper, and this test is the guard.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen, waitFor } from '@testing-library/react'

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

beforeEach(async () => {
  cleanup()
  apiGet.mockReset()
  window.localStorage.setItem('pages-active-workspace', WORKSPACE)
  window.localStorage.setItem('language.locale', JSON.stringify('ar'))
  await ensureCatalog('ar')
  apiGet.mockImplementation(async (path: string) =>
    String(path).includes('/api/billing/invoices')
      ? { rows: [], totalCount: 0, page: 1, pageCount: 1, timeZone: 'Africa/Cairo' }
      : summary,
  )
})

afterEach(() => {
  window.localStorage.removeItem('language.locale')
})

describe('the billing screen in Arabic', () => {
  it('wraps the three totals in a direction-auto isolate and keys the correction line', async () => {
    // The route sends minor units and the screen formats them the way it formats an invoice row, so
    // the totals read in the reader's digits rather than in a string the server wrote. This test
    // guards the isolate, not the glyphs: the expected strings come from the same formatter.
    const net = formatAppNumber(1_250, { style: 'currency', currency: 'EGP' })
    const tax = formatAppNumber(175, { style: 'currency', currency: 'EGP' })
    const gross = formatAppNumber(1_425, { style: 'currency', currency: 'EGP' })

    const { container } = render(<BillingScreen />)
    await waitFor(() => expect(container.textContent).toContain(net))

    const wrapped = [...container.querySelectorAll('bdi[dir="auto"]')].map((el) => el.textContent)
    expect(wrapped).toContain(net)
    expect(wrapped).toContain(tax)
    expect(wrapped).toContain(gross)
    // The correction is keyed Arabic, so it is page-direction text with the number isolated by
    // the translator, not an auto-direction island (which would take its direction from the
    // Latin number and read the Arabic sentence left to right).
    const li = [...container.querySelectorAll('li')].find((el) =>
      el.textContent?.includes('إشعار دائن'),
    )
    expect(li).toBeTruthy()
    expect(li?.textContent).toContain('\u2068CN-2026-0002\u2069')
    expect(li?.querySelector('bdi')).toBeNull()
    // Nothing is left as a bare text node beside its label.
    expect(screen.queryByText(net, { selector: 'span' })).toBeNull()
  })
})
