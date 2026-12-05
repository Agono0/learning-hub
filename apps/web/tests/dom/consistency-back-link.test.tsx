/**
 * /consistency: the way back to Metrics reads as a way back.
 *
 * The error branch rendered a ghost button whose whole label was the word "Metrics". Sitting alone
 * under the failure callout it read as a section heading with nothing under it, so a reader could
 * not tell it was a link. It now names the destination and carries the same left arrow the other
 * back links in the app use.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

vi.mock('@/lib/transport', () => ({
  apiGet: vi.fn(() => Promise.reject(new Error('HTTP 500: {"error":"boom"}'))),
  apiSend: vi.fn(() => Promise.reject(new Error('HTTP 500: {"error":"boom"}'))),
}))

import ConsistencyPage from '../../app/consistency/page'

afterEach(cleanup)

describe('/consistency when the load fails', () => {
  it('offers a link back to Metrics that says where it goes', async () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    render(
      <QueryClientProvider client={client}>
        <ConsistencyPage />
      </QueryClientProvider>,
    )
    const back = await screen.findByRole('link', { name: /Back to Metrics/i })
    expect(back.getAttribute('href')).toBe('/metrics')
  })

  it('no longer renders a bare "Metrics" label in place of a link', async () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    render(
      <QueryClientProvider client={client}>
        <ConsistencyPage />
      </QueryClientProvider>,
    )
    const links = await screen.findAllByRole('link')
    const bare = links.filter((l) => (l.textContent ?? '').trim() === 'Metrics')
    expect(bare).toHaveLength(0)
  })
})
