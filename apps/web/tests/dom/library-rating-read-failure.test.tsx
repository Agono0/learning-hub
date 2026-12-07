/**
 * The Community Library's rating row draws the average and the stars from GET
 * /api/online/library/ratings. A failed read left the row saying "no ratings yet", which is a claim
 * about other readers rather than about the read, and it left the rating buttons live against a
 * state nobody had loaded. These assert the failure is said with a retry, that the retry re-reads,
 * and that a read which answers still draws the average.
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
import { en as enHub } from '@learning-hub/core/i18n/catalogs/lanes/online-hub'
import { en as enShared } from '@learning-hub/core/i18n/catalogs/lanes/s4-english-leftovers'
import { LibraryRating } from '../../src/components/online/LibraryPanels'

const NONE = enHub['online.hub.library.panel.rating.none']!
const TRY_AGAIN = enShared['s4.el.shared.loadFailure.tryAgain']!
const rating = { score: 4.25, count: 9 }
// The count is an ICU plural, so the assertion reads the part of the sentence the average fills.
const summary = new RegExp(
  (enHub['online.hub.library.panel.rating.summary'] as string)
    .split('·')[0]!
    .replace('{max}', '5')
    .replace('{score}', rating.score.toFixed(1))
    .trim()
    .replace(/[.*+?^${}()|[\]\\]/g, '\\$&'),
)

/** Only the rating read varies here. */
function serve(ratingRead: () => Promise<unknown>) {
  stub.get.mockImplementation(async (path: string) => {
    if (String(path).includes('/api/online/library/ratings')) return ratingRead()
    return {}
  })
  stub.send.mockResolvedValue({})
}

const mount = () => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <LibraryRating itemId="item-1" installed authorKey="nour" />
    </QueryClientProvider>,
  )
}

afterEach(() => {
  cleanup()
  stub.get.mockReset()
  stub.send.mockReset()
})

describe('the library rating row on a failed read', () => {
  it('says the read failed instead of saying there are no ratings', async () => {
    serve(async () => {
      throw new Error('boom')
    })
    mount()

    expect(await screen.findByTestId('localized-load-failure')).toBeTruthy()
    expect(screen.queryByText(NONE)).toBeNull()
    expect(screen.queryByRole('button', { name: /rate/i })).toBeNull()
  })

  it('offers a retry that re-reads and draws the average', async () => {
    let attempt = 0
    serve(async () => {
      attempt += 1
      if (attempt === 1) throw new Error('boom')
      return rating
    })
    mount()

    fireEvent.click(await screen.findByRole('button', { name: TRY_AGAIN }))

    expect(await screen.findByText(summary)).toBeTruthy()
    await waitFor(() => expect(screen.queryByTestId('localized-load-failure')).toBeNull())
  })

  it('draws the average when the read answers', async () => {
    serve(async () => rating)
    mount()

    expect(await screen.findByText(summary)).toBeTruthy()
    expect(screen.queryByText(NONE)).toBeNull()
    expect(screen.queryByTestId('localized-load-failure')).toBeNull()
  })
})
