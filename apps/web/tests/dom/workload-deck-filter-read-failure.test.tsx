/**
 * The workload deck filter must not draw a failed deck read as "one deck".
 *
 * The filter's options come from /api/decks. When that read failed the select held only "All
 * decks", which reads as an account with one deck rather than a read that never answered. The
 * panel now says the deck list could not be loaded, with a retry.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

const transport = vi.hoisted(() => ({ apiGet: vi.fn(), apiSend: vi.fn() }))

vi.mock('@/lib/transport', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/transport')>()
  return {
    ...actual,
    apiGet: (path: string, params?: Record<string, unknown>) => transport.apiGet(path, params),
    apiSend: (path: string, method: string, body?: unknown) => transport.apiSend(path, method, body),
  }
})
vi.mock('@/lib/use-app-translator', () => ({
  useAppTranslator: () => ({ t: (key: string) => key, locale: 'en', dir: 'ltr' }),
}))

import { WorkloadStudio } from '../../src/components/WorkloadStudio'

function mount() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <WorkloadStudio />
    </QueryClientProvider>,
  )
}

beforeEach(() => {
  transport.apiGet.mockImplementation((path: string) => {
    if (String(path).startsWith('/api/decks')) return Promise.reject(new Error('unavailable'))
    return Promise.resolve({ days: [], totals: {} })
  })
  transport.apiSend.mockResolvedValue({ ok: true })
})

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

describe('the workload deck filter when the deck list did not load', () => {
  it('says the deck list failed and offers a retry', async () => {
    mount()
    await waitFor(() => {
      expect(screen.getByText('s4.el.shared.loadFailure.tryAgain')).toBeTruthy()
    })
  })
})
