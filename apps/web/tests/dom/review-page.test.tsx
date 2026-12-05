/**
 * /review, mounted whole with its real translator and real UI parts; only the transport and the
 * URL are stubbed. A mixed-practice link (?courseId=1) starts the session at once, so the two
 * states a learner can land in with no card on screen are reachable without clicking:
 *  - a session that loaded with no cards says there is nothing due;
 *  - a session that failed to load must NOT say that. Telling someone with hundreds of cards they
 *    are done for the day is the defect the page's own comment warns about. It offers Try again,
 *    and pressing it reads the session again and lands in the right state.
 * Stubbed payloads are invented but shaped by the page's SessionPayload type.
 * Each test sets its own stub values; there is no beforeEach on the stub (see the note in
 * diagnostics-duplicates-page.test.tsx).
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
  useSearchParams: () => new URLSearchParams('courseId=1'),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  usePathname: () => '/review',
}))
import { HubApiError } from '@/lib/transport'
import ReviewPage from '../../app/review/page'

afterEach(cleanup)

const reviewReads = () => stub.get.mock.calls.filter(([p]) => String(p).startsWith('/api/review'))

function serve(session: () => Promise<unknown>) {
  stub.get.mockImplementation(async (path: string) => {
    if (path.startsWith('/api/decks')) return { decks: [] }
    if (path.startsWith('/api/settings')) return { settings: {} }
    if (path.startsWith('/api/review')) return session()
    return {}
  })
  stub.send.mockResolvedValue({})
}

function mount() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <ReviewPage />
    </QueryClientProvider>,
  )
}

describe('/review with no card on screen', () => {
  it('a loaded session with no cards says nothing is due', async () => {
    serve(async () => ({ cards: [], course: null }))
    mount()
    await screen.findByText('No cards due in this deck.')
    expect(screen.queryByRole('button', { name: /try again/i })).toBeNull()
    expect(reviewReads().length).toBe(1)
    expect(String(reviewReads()[0]![0])).toContain('courseId=1')
  })

  it('a failed session does not say nothing is due, and Try again reads it again', async () => {
    let attempt = 0
    serve(async () => {
      attempt += 1
      if (attempt === 1) throw new HubApiError(500, 'boom')
      return { cards: [], course: null }
    })
    mount()
    const retry = await screen.findByRole('button', { name: /try again/i })
    expect(screen.queryByText('No cards due in this deck.')).toBeNull()
    expect(reviewReads().length).toBe(1)
    fireEvent.click(retry)
    await waitFor(() => expect(reviewReads().length).toBe(2))
    await screen.findByText('No cards due in this deck.')
    expect(screen.queryByRole('button', { name: /try again/i })).toBeNull()
  })
})
