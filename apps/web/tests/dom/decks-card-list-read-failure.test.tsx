/**
 * /decks draws its card count and its Leitner progression from GET /api/cards. A failed read left
 * the count at zero and hid the progression, so the page said a deck the person had just filled was
 * empty. These assert the count is not drawn from a read that never answered, that the failure is
 * said with a retry, and that a read which answers is unchanged.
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
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: () => {}, replace: () => {}, back: () => {}, prefetch: () => {} }),
  usePathname: () => '/decks',
  useSearchParams: () => new URLSearchParams(''),
}))
// The vacation switch reads its own payload as `data.decks` with no guard and throws when the read
// has not answered (see #6662); it is not the surface under test here.
vi.mock('@/components/decks/VacationSwitch', () => ({ VacationSwitch: () => null }))
import { en as enDecks } from '@learning-hub/core/i18n/catalogs/lanes/l7-review-flow'
import { en as enShared } from '@learning-hub/core/i18n/catalogs/lanes/s4-english-leftovers'
import DecksPage from '../../app/decks/page'

const TRY_AGAIN = enShared['s4.el.shared.loadFailure.tryAgain']!

const deck = { id: 1, name: 'Arabic 1', emoji: '📚', due: 3, total: 12, newCount: 2, paused: false }
const card = {
  id: 11,
  deckId: 1,
  type: 'basic',
  content: { front: 'What is 2 + 2?', back: '4' },
  tags: [],
  source: null,
  state: 0,
  reps: 0,
  lapses: 0,
  stability: 0,
  due: '2026-12-08T00:00:00.000Z',
  suspended: false,
}

/** Only the card list read varies here; the deck list answers with one deck. */
function serve(cardsRead: () => Promise<unknown>) {
  stub.get.mockImplementation(async (path: string) => {
    if (String(path).startsWith('/api/cards')) return cardsRead()
    if (String(path).startsWith('/api/decks')) return { decks: [deck] }
    return {}
  })
  stub.send.mockResolvedValue({})
}

const countLine = (n: number) =>
  (enDecks['l7.decks.count.all'] as string).replace('{count}', String(n))

const mount = () => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <DecksPage />
    </QueryClientProvider>,
  )
}

afterEach(() => {
  cleanup()
  stub.get.mockReset()
  stub.send.mockReset()
})

describe('/decks card list on a failed read', () => {
  it('says the read failed instead of counting zero cards', async () => {
    serve(async () => {
      throw new Error('boom')
    })
    mount()

    expect(await screen.findByTestId('localized-load-failure')).toBeTruthy()
    expect(screen.queryByText(countLine(0))).toBeNull()
  })

  it('offers a retry that re-reads and counts the cards', async () => {
    let attempt = 0
    serve(async () => {
      attempt += 1
      if (attempt === 1) throw new Error('boom')
      return { cards: [card] }
    })
    mount()

    fireEvent.click(await screen.findByRole('button', { name: TRY_AGAIN }))

    await waitFor(() => expect(screen.queryByTestId('localized-load-failure')).toBeNull())
    expect(screen.getByText(countLine(1))).toBeTruthy()
  })

  it('counts the cards when the read answers', async () => {
    serve(async () => ({ cards: [card] }))
    mount()

    expect(await screen.findByText(countLine(1))).toBeTruthy()
    expect(screen.queryByTestId('localized-load-failure')).toBeNull()
  })
})
