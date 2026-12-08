/**
 * The pinned-quotes picker, when the library read fails.
 *
 * The picker's options come from GET /api/quotes?mode=all. A failed read left the placeholder saying
 * "Choose a quote" over an empty list and Pin dead, which reads as a library with nothing in it
 * rather than a read that never answered. The picker names the read now, with the retry.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

const h = vi.hoisted(() => ({ apiGet: vi.fn(), apiSend: vi.fn(async () => ({ ok: true })) }))

vi.mock('@/lib/transport', () => ({ apiGet: h.apiGet, apiSend: h.apiSend }))

import { GoalQuotePins } from '../../src/components/quotes/GoalQuotePins'

function mount() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <GoalQuotePins goalId={1} />
    </QueryClientProvider>,
  )
}

beforeEach(() => {
  h.apiGet.mockReset()
  h.apiGet.mockImplementation(async (path: string) => {
    if (String(path).startsWith('/api/quotes')) throw new Error('Request failed (500)')
    if (String(path).includes('/api/goals/1/quotes')) return { quotes: [] }
    return {}
  })
})
afterEach(() => cleanup())

describe('the quote picker when the library read failed', () => {
  it('names the library read instead of drawing an empty picker', async () => {
    mount()
    fireEvent.click(await screen.findByText(/Pin a quote/))

    await waitFor(() => {
      expect(screen.getByTestId('localized-load-failure')).toBeTruthy()
    })
    expect(screen.queryByText('Choose a quote')).toBeNull()
  })
})
