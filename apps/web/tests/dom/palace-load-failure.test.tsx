/**
 * /palace: a failed load shows the failure, not the server's error text.
 *
 * The error branch used to render `(list.error as Error).message`, which the transport builds from
 * the response body. It now renders LoadFailure, which classifies the error and never echoes it.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

vi.mock('next/navigation', () => ({
  useSearchParams: () => new URLSearchParams(''),
  useRouter: () => ({ push: () => {}, replace: () => {}, back: () => {}, prefetch: () => {} }),
  usePathname: () => '/palace',
}))

vi.mock('@/lib/transport', () => ({
  apiGet: vi.fn(() => Promise.reject(new Error('HTTP 500: {"error":"boom"}'))),
  apiSend: vi.fn(() => Promise.reject(new Error('HTTP 500: {"error":"boom"}'))),
}))

import PalacePage from '../../app/palace/page'

afterEach(cleanup)

describe('/palace when the load fails', () => {
  it('names what did not load and never prints the error message', async () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    render(
      <QueryClientProvider client={client}>
        <PalacePage />
      </QueryClientProvider>,
    )
    expect(await screen.findByText(/Couldn't load/)).toBeTruthy()
    expect(document.body.textContent ?? '').not.toContain('boom')
  })
})
