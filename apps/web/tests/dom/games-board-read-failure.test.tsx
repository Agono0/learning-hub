/**
 * The matching board, when the game read fails.
 *
 * Picking a deck starts the game read. When that read failed the area under the picker stayed empty
 * and nothing said why, so a deck that loaded looked like a board with no playable cards. It names
 * the read now, with the retry.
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
  h.apiGet.mockImplementation(async (path: string) => {
    if (String(path).startsWith('/api/decks')) {
      return { decks: [{ id: 1, name: 'Deck A', emoji: '', cardCount: 3 }] }
    }
    if (String(path).startsWith('/api/games')) throw new Error('Request failed (500)')
    return {}
  })
  h.apiSend.mockReset()
  h.apiSend.mockImplementation(async () => ({ ok: true }))
})
afterEach(() => cleanup())

describe('the matching board when the game read failed', () => {
  it('says the board could not be read and offers the retry', async () => {
    mount()
    fireEvent.click(await screen.findByText('Deck A'))

    await waitFor(() => {
      expect(screen.getByText('s4.el.shared.loadFailure.tryAgain')).toBeTruthy()
    })
  })
})
