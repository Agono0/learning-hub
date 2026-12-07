/**
 * #2275: a finished session used to stack four analytics panels under the one line the learner came
 * for, and measured 2185 px tall at 390. The meter, the radar and the calibration studio now sit
 * behind one closed "Session insights" disclosure, using the pattern the setup screen already uses
 * for its options. Nothing is deleted: every panel is still reachable.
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
  useSearchParams: () => new URLSearchParams('courseId=1'),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  usePathname: () => '/review',
}))

import { en as enReview } from '@learning-hub/core/i18n/catalogs/lanes/l7-review-flow'
import { en as enMeta } from '@learning-hub/core/i18n/catalogs/lanes/a11-metacognition'
import ReviewPage from '../../app/review/page'

const CARD = {
  id: 1,
  deckId: 1,
  type: 'basic',
  content: { basic: { front: 'the capital of Egypt', back: 'Cairo' } },
  tags: [],
  state: 0,
  reps: 0,
  stability: 1,
  due: '2026-12-06T00:00:00.000Z',
}

function serve() {
  stub.get.mockImplementation(async (path: string) => {
    if (path.startsWith('/api/decks')) return { decks: [] }
    if (path.startsWith('/api/settings')) return { settings: {} }
    // The calibration studio only mounts with a real sample: an empty body would make the
    // "it is inside the disclosure" assertion pass on a card that never rendered.
    if (path.startsWith('/api/cognitive/metacognition'))
      return { trials: [{ cardId: 1, confidence: 0.6, outcome: 1 }], sampleSize: 1 }
    if (path.startsWith('/api/review')) return { cards: [CARD], course: null }
    return {}
  })
  // A graded card has to look graded: onSuccess bails on `!data.ok`, and without a revlogId and
  // interval the summary never renders.
  stub.send.mockResolvedValue({
    ok: true,
    revlogId: 1,
    preReview: { state: 0, reps: 0, stability: 1, due: '2026-12-06T00:00:00.000Z' },
    intervalDays: 1,
    xp: 1,
  })
}

function mount() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <ReviewPage />
    </QueryClientProvider>,
  )
}

afterEach(cleanup)

describe('#2275 the telemetry sits behind one closed disclosure', () => {
  it('puts the calibration studio inside a closed Session insights disclosure', async () => {
    serve()
    mount()

    fireEvent.click(await screen.findByRole('button', { name: enReview['l7.review.reveal']! }))
    // The page's own shortcut: 1-4 grade the revealed card. Grading is what lands the summary.
    fireEvent.keyDown(document.body, { key: '3' })

    const label = await screen.findByText(enReview['l7.review.insights']!)
    const details = label.closest('details')
    expect(details).not.toBeNull()
    expect(details!.open).toBe(false)
    // The calibration studio is inside it, not beside it.
    expect(screen.getByText(enMeta['mtc.calib.title']!).closest('details')).toBe(details)
  })
})
