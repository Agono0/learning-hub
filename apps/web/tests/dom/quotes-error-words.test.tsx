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
    expect(text).toContain(
      'Wait a moment and try again. If it keeps failing, try again in a few minutes.',
    )
    expect(text).not.toContain('SQLITE')
  })
})
