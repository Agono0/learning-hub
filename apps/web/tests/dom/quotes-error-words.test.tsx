/**
 * The quotes page shows the shared recovery sentence for a failed load, not the server's message.
 * Only the load Callouts are driven (daily quote and library grid). The mutation Callouts use the
 * same one-line change and are covered by the UI spec in Release.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

const failure = Object.assign(new Error('SQLITE_BUSY at db.ts:41'), { status: 500 })

vi.mock('@/lib/transport', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/lib/transport')>()),
  apiGet: () => Promise.reject(failure),
}))

import QuotesPage from '../../app/quotes/page'
import { en as s4En } from '@learning-hub/core/i18n/catalogs/lanes/s4-english-leftovers'

afterEach(() => cleanup())

describe('quotes page load failures', () => {
  it('prints the recovery sentence and none of the server text', async () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    render(
      <QueryClientProvider client={client}>
        <QuotesPage />
      </QueryClientProvider>,
    )
    const alerts = await screen.findAllByRole('alert')
    const text = alerts.map((a) => a.textContent).join(' | ')
    expect(text).toContain(s4En['s4.el.failure.recovery.server'])
    expect(text).not.toContain('SQLITE')
  })
})
