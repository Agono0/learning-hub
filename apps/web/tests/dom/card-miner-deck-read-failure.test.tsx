/**
 * The card miner's deck picker is drawn from GET /api/decks. A failed read left an empty picker and
 * a Save button that could never enable, so mining a text into cards looked broken and nothing said
 * why. These assert the failure is said with a retry, that the retry re-reads and offers the decks,
 * and that a read which answers is unchanged.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

const stub = vi.hoisted(() => ({ get: vi.fn(), send: vi.fn() }))
vi.mock('@/lib/transport', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/transport')>()
  return { ...actual, apiGet: stub.get, apiSend: stub.send }
})
import { en as enShared } from '@learning-hub/core/i18n/catalogs/lanes/s4-english-leftovers'
import { CardMinerSheet } from '../../src/components/CardMinerSheet'

const TRY_AGAIN = enShared['s4.el.shared.loadFailure.tryAgain']!
const DECK = 'Arabic 1'

/** Only the deck read varies here. */
function serve(decksRead: () => Promise<unknown>) {
  stub.get.mockImplementation(async (path: string) => {
    if (String(path).startsWith('/api/decks')) return decksRead()
    return {}
  })
  stub.send.mockResolvedValue({})
}

const mount = () => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <CardMinerSheet open initialText="Some text to mine." onClose={() => {}} />
    </QueryClientProvider>,
  )
}

afterEach(() => {
  cleanup()
  stub.get.mockReset()
  stub.send.mockReset()
})

describe('the card miner on a failed deck read', () => {
  it('says the read failed instead of offering an empty picker', async () => {
    serve(async () => {
      throw new Error('boom')
    })
    mount()

    expect(await screen.findByTestId('localized-load-failure')).toBeTruthy()
    expect(screen.queryByRole('combobox')).toBeNull()
  })

  it('offers a retry that re-reads and offers the decks', async () => {
    let attempt = 0
    serve(async () => {
      attempt += 1
      if (attempt === 1) throw new Error('boom')
      return { decks: [{ id: 1, name: DECK, emoji: null, due: 0, total: 0 }] }
    })
    mount()

    fireEvent.click(await screen.findByRole('button', { name: TRY_AGAIN }))

    expect(await screen.findByRole('combobox')).toBeTruthy()
    expect(await screen.findByText(DECK)).toBeTruthy()
    await waitFor(() => expect(screen.queryByTestId('localized-load-failure')).toBeNull())
  })

  it('offers the decks when the read answers', async () => {
    serve(async () => ({ decks: [{ id: 1, name: DECK, emoji: null, due: 0, total: 0 }] }))
    mount()

    expect(await screen.findByRole('combobox')).toBeTruthy()
    expect(await screen.findByText(DECK)).toBeTruthy()
    expect(screen.queryByTestId('localized-load-failure')).toBeNull()
  })
})
