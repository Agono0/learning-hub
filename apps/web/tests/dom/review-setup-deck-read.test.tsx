/**
 * /review's setup panel takes every number it shows from `/api/decks`: the "N cards due" headline,
 * each deck's count, and the session the Start button would open. When that read failed the panel
 * painted "No decks yet" over a full library and left Start live, so the person was told their day
 * was clear and could open an empty session. These assert the failure is said with a retry, that
 * the retry re-reads, and that a read which answers still paints the deck list.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

const stub = vi.hoisted(() => ({ get: vi.fn(), send: vi.fn() }))
vi.mock('@/lib/transport', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/transport')>()
  return { ...actual, apiGet: stub.get, apiSend: stub.send }
})
vi.mock('next/navigation', () => ({
  useSearchParams: () => new URLSearchParams(''),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  usePathname: () => '/review',
}))
import { en as enReview } from '@learning-hub/core/i18n/catalogs/lanes/l7-review-flow'
import { en as enFailureWhat } from '@learning-hub/core/i18n/catalogs/lanes/failure-what'
import { en as enShared } from '@learning-hub/core/i18n/catalogs/lanes/s4-english-leftovers'
import ReviewPage from '../../app/review/page'

const NO_DECKS = enReview['l7.review.setup.noDecks.title']!
const START = enReview['l7.review.start']!
const TRY_AGAIN = enShared['s4.el.shared.loadFailure.tryAgain']!
const DECK_NAME = 'Arabic 1'

const decks = {
  decks: [{ id: 1, name: DECK_NAME, emoji: '📚', due: 7, total: 20 }],
}

/** Only the deck read varies here; the other reads the page makes answer with quiet shapes. */
function serve(decksRead: () => Promise<unknown>) {
  stub.get.mockImplementation(async (path: string) => {
    if (String(path).startsWith('/api/decks')) return decksRead()
    if (String(path).startsWith('/api/settings')) return { settings: {} }
    // The heatmap under the deck picker reads its own range; an empty year is a quiet shape.
    if (String(path).startsWith('/api/review/heatmap'))
      return { days: [], range: 'month', today: '2026-12-07' }
    return {}
  })
  stub.send.mockResolvedValue({})
}

const mount = () => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <ReviewPage />
    </QueryClientProvider>,
  )
}

afterEach(() => {
  cleanup()
  stub.get.mockReset()
  stub.send.mockReset()
})

describe('/review setup on a failed deck read', () => {
  it('does not claim the library is empty and does not offer Start', async () => {
    serve(async () => {
      throw new Error('boom')
    })
    mount()

    expect(await screen.findByTestId('localized-load-failure')).toBeTruthy()
    expect(screen.queryByText(NO_DECKS)).toBeNull()
    expect(screen.queryByRole('button', { name: START })).toBeNull()
    expect(enFailureWhat['failure.what.decks']).toBeTruthy()
  })

  it('offers a retry that re-reads and paints the decks', async () => {
    let attempt = 0
    serve(async () => {
      attempt += 1
      if (attempt === 1) throw new Error('boom')
      return decks
    })
    mount()

    fireEvent.click(await screen.findByRole('button', { name: TRY_AGAIN }))

    expect(await screen.findByRole('button', { name: new RegExp(DECK_NAME) })).toBeTruthy()
    expect(screen.queryByTestId('localized-load-failure')).toBeNull()
    expect(screen.queryByText(NO_DECKS)).toBeNull()
  })

  it('paints the deck list and Start when the read answers', async () => {
    serve(async () => decks)
    mount()

    expect(await screen.findByRole('button', { name: new RegExp(DECK_NAME) })).toBeTruthy()
    expect(screen.getByRole('button', { name: START })).toBeTruthy()
    expect(screen.queryByTestId('localized-load-failure')).toBeNull()
  })
})
