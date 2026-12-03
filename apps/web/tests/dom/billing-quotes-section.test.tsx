/**
 * The quotes section, mounted the way the page mounts it.
 *
 * This is a behaviour test, not a rendering test. `QuotesSection` is mounted with no props and does
 * its own reads through `@/lib/transport`, which is the only thing faked because the route behind it
 * is proved by the quotes route tests.
 *
 * What it proves: a quote's two days reach the screen as dates a person reads ("Mar 15, 2026"), not
 * as the stored day key ("2026-03-15"), which is what a raw ISO string looks like in a sentence.
 *
 * What it does not prove: layout. There is no layout engine here, so overflow, Arabic direction and
 * a 360px screen are owed to a run that takes real pictures of the page.
 */
import React from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

const quotes = {
  quotes: [
    {
      id: 'q1',
      number: 'Q-2026-001',
      plan: 'paid',
      seats: 5,
      period: 'annual',
      currency: 'USD',
      totalMinor: 120000,
      pricedOn: '2026-03-01',
      issuedOn: '2026-03-01',
      expiresOn: '2026-03-31',
      state: 'open',
      statement: 'This quote charges nothing.',
    },
  ],
  expiryDays: 30,
}

vi.mock('@/lib/transport', () => ({
  apiGet: (url: string) => {
    const bodies: Record<string, unknown> = {
      '/api/admin/workspaces': { workspaces: [{ id: 'ws-1' }] },
      '/api/billing/quotes': quotes,
    }
    return Promise.resolve(bodies[url] ?? {})
  },
  apiSend: () => Promise.resolve({}),
  HubApiError: class extends Error {},
}))

// Imported after the mock so the section picks up the faked transport.
import { QuotesSection } from '@/components/billing/QuotesSection'

beforeEach(() => {
  // nothing to reset: the fixture is read-only for this file
})

function mount() {
  // The section resolves its workspace through the shared cache, so the mount needs the provider the
  // app's own Providers gives it. A fresh client per mount keeps one test's answers out of the next.
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <QuotesSection locale="en" />
    </QueryClientProvider>,
  )
}

describe('the quotes section mounted as the page mounts it', () => {
  it('prints the two quote days as dates, not as the stored day keys', async () => {
    mount()
    await screen.findByText('Q-2026-001')

    expect(screen.getByText(/Expires: Mar 31, 2026/)).toBeTruthy()
    expect(screen.getByText(/Prices read on: Mar 1, 2026/)).toBeTruthy()
    // The stored key must not reach the screen.
    expect(screen.queryByText(/2026-03-31/)).toBeNull()
    expect(screen.queryByText(/2026-03-01/)).toBeNull()
  })
})
