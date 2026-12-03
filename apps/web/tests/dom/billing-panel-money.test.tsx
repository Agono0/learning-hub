/**
 * The billing panel's money, rendered from a payload that carries the exponent (unit C5, lane A).
 *
 * The panel used to divide minor units by 100 and print two decimals, so a currency whose exponent
 * is not 2 read wrong by a factor of ten or a hundred. This mounts the real panel with the props the
 * page passes and asserts the string a person reads for a plan price in JPY (exponent 0) and BHD
 * (exponent 3), and that USD still reads the way it always did.
 *
 * What it does not prove: that the overview payload carries the exponent. It does not yet - the
 * invoice and profile mappers drop the column - and `billing-overview-exponent.test.ts` is the test
 * that holds that gap open.
 */
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { describe, expect, it } from 'vitest'
import { BillingPanel } from '@/components/BillingPanel'

function overview(currency: string, planAmountMinor: number, currencyExponent?: number) {
  return {
    workspaceId: 'ws-1',
    now: '2026-05-01T00:00:00Z',
    plan: { plan: 'free', limits: {}, source: 'entitlements', resolvedAt: '2026-05-01T00:00:00Z', warnings: [] },
    profile: {
      currency,
      ...(currencyExponent === undefined ? {} : { currencyExponent }),
      period: 'monthly' as const,
      planAmountMinor,
      pausedUntil: null,
      lastCurrencyChangeOn: null,
      retentionYears: 7,
      retentionSourceNote: 'legal minimum',
    },
    method: {
      row: { present: false, line: 'No card on file', note: '', neverShows: [] },
      expiry: { warning: false, banner: '', mail: false },
      neverShows: [],
    },
    period: { current: 'monthly' as const, annualToMonthlyNote: '' },
    currency: {
      note: '',
      boundaries: { changesIssuedInvoices: false as const, changesBillingTimezone: false as const, changesMidPeriod: false as const },
    },
    pause: { offerControl: false, note: null, pausedUntil: null },
    retention: {
      legalMinimum: [],
      deletion: { deletesContentOnSchedule: true as const, deletesBillingRecords: false as const, stripsContentReferences: true as const, showsKeptUntilLine: true as const },
      dataRequest: { erasesContentPersonalData: true as const, keepsBillingMinimum: [], reportSaysSo: true as const },
      voided: { kept: true as const, reason: '', keepUntilUnchanged: true as const },
      years: 7,
      sourceNote: '',
    },
    invoices: [],
    summary: { year: 2026, empty: true, lines: [], subtotals: [], splitByCurrency: false, note: '' },
    summaryDownload: { allowed: false, reason: 'no invoices' },
    gaps: { gaps: [], unexplained: [] },
  }
}

// The panel reads the workspace through the app's query cache, so it needs the provider the page mounts.
const render = (payload: ReturnType<typeof overview>) =>
  renderToStaticMarkup(
    <QueryClientProvider client={new QueryClient()}>
      <BillingPanel locale="en" initial={payload as never} />
    </QueryClientProvider>,
  )

describe('the billing panel renders money with the exponent the row froze', () => {
  it('shows a zero-decimal currency as whole units, not hundredths', () => {
    const html = render(overview('JPY', 1000, 0))
    expect(html).toContain('¥1,000')
    expect(html).not.toContain('¥10')
  })

  it('shows a three-decimal currency with three decimals', () => {
    const html = render(overview('BHD', 1000, 3))
    // Intl puts a no-break space between the code and the amount.
    expect(html).toContain('BHD\u00a01.000')
  })

  it('keeps two decimals for a currency with exponent 2', () => {
    const html = render(overview('USD', 120000, 2))
    expect(html).toContain('$1,200.00')
  })

  it('falls back to two decimals for a payload with no exponent, which is what the payload sends today', () => {
    const html = render(overview('USD', 120000))
    expect(html).toContain('$1,200.00')
  })
})
