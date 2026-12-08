/**
 * The generation ladder, when its request fails.
 *
 * The matrix is the answer to a POST to /api/cognitive/generation. A failed request drew nothing at
 * all under the concept picker, so the panel was blank with no reason. It names the read now, with
 * the retry.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

const h = vi.hoisted(() => ({ apiGet: vi.fn(), apiSend: vi.fn() }))

vi.mock('@/lib/transport', () => ({ apiGet: h.apiGet, apiSend: h.apiSend }))
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}))
vi.mock('@/lib/use-app-translator', () => ({
  useAppTranslator: () => ({ t: (key: string) => key, locale: 'en', dir: 'ltr' }),
}))

import GamesPage from '../../app/games/page'

function mount() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <GamesPage />
    </QueryClientProvider>,
  )
}

beforeEach(() => {
  h.apiGet.mockReset()
  h.apiGet.mockImplementation(async () => ({}))
  h.apiSend.mockReset()
  h.apiSend.mockImplementation(async (path: string) => {
    if (String(path).includes('/api/cognitive/generation')) throw new Error('Request failed (500)')
    return { ok: true }
  })
})
afterEach(() => cleanup())

describe('the generation ladder when its request failed', () => {
  it('says the ladder could not be built and offers the retry', async () => {
    mount()
    fireEvent.click(await screen.findByText('Generation Matrix'))

    await waitFor(() => {
      expect(screen.getByText('s4.el.shared.loadFailure.tryAgain')).toBeTruthy()
    })
  })
})
