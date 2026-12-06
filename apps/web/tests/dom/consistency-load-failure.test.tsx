/**
 * /consistency: a failed load says so in words, not in the error's own message.
 *
 * Before this branch the error branch rendered `(q.error as Error).message` inside a Callout, so
 * the response body appeared on the page. It now renders LoadFailure, which classifies the error
 * and never echoes it.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

vi.mock('@/lib/transport', () => ({
  apiGet: vi.fn(() => Promise.reject(new Error('HTTP 500: {"error":"boom"}'))),
  apiSend: vi.fn(() => Promise.reject(new Error('HTTP 500: {"error":"boom"}'))),
}))

import ConsistencyPage from '../../app/consistency/page'

afterEach(cleanup)

describe('/consistency when the load fails', () => {
  it('names what did not load', async () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    render(
      <QueryClientProvider client={client}>
        <ConsistencyPage />
      </QueryClientProvider>,
    )
    expect(await screen.findByText(/Couldn't load/)).toBeTruthy()
  })

  it('never prints the error message itself', async () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    render(
      <QueryClientProvider client={client}>
        <ConsistencyPage />
      </QueryClientProvider>,
    )
    await screen.findByText(/Couldn't load/)
    await waitFor(() => expect(document.body.textContent ?? '').not.toContain('boom'))
  })
})
