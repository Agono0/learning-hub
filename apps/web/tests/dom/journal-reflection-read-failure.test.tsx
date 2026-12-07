/**
 * A reflection box opened blank over an answer that existed.
 *
 * The weekly prompts are seeded from `/api/journal/reflections`, and a box saves on blur whenever
 * its text differs from what was stored. A failed read left every box blank, so the first thing
 * typed into one was sent as the whole answer and replaced the reflection that was already there.
 * The prompt rows now wait for the read: a failure says so with a retry, and no box is drawn that
 * could be saved over the answers.
 */
import React from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { en as failureWhat } from '@learning-hub/core/i18n/catalogs/lanes/failure-what'

const transport = vi.hoisted(() => ({ apiGet: vi.fn(), apiSend: vi.fn() }))
vi.mock('@/lib/transport', () => transport)
vi.mock('next/navigation', () => ({ useSearchParams: () => new URLSearchParams('tab=weekly') }))
vi.mock('@/components/TransportPanel', () => ({
  useAiStatus: () => ({ data: { configured: false } }),
}))
vi.mock('@/lib/useGsapReveal', () => ({ useGsapReveal: () => ({ current: null }) }))
vi.mock('@/lib/write-failure', () => ({
  writeFailureText: () => 'Entry was not saved',
  writeFailureNotice: vi.fn(),
}))

import JournalPage from '../../app/journal/page'

const PROMPT = 'What went well this week?'
const ANSWER = 'I finished the migration'

const weekly = {
  weekStart: '2026-12-07',
  days: [],
  totals: { reviews: 0, xp: 0, focusMinutes: 0, habitsDone: 0 },
  prompts: [PROMPT],
  moodAvg: null,
}

function mount() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <JournalPage />
    </QueryClientProvider>,
  )
}

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

describe('the weekly reflection answers', () => {
  it('does not draw an answer box when their stored answers could not be read', async () => {
    transport.apiGet.mockImplementation((url: string) => {
      if (url.includes('/reflections')) return Promise.reject(new Error('Request failed (500)'))
      if (url.includes('/weekly')) return Promise.resolve(weekly)
      return Promise.resolve({ entries: [] })
    })
    mount()

    const failure = await screen.findByTestId('localized-load-failure')
    expect(failure.textContent).toContain(failureWhat['failure.what.reflectionAnswers'])
    // The prompt itself may still be shown; what must not be is a box seeded from a read that
    // never answered, because the blur would save its blankness over the stored answer.
    expect(screen.queryByPlaceholderText(/leave it empty to skip/i)).toBeNull()
    expect(transport.apiSend).not.toHaveBeenCalled()
  })

  it('offers a retry that re-reads and then seeds the answer that was stored', async () => {
    let attempts = 0
    transport.apiGet.mockImplementation((url: string) => {
      if (url.includes('/reflections')) {
        attempts += 1
        return attempts === 1
          ? Promise.reject(new Error('Request failed (500)'))
          : Promise.resolve({ reflections: [{ promptIndex: 0, promptText: PROMPT, answer: ANSWER }] })
      }
      if (url.includes('/weekly')) return Promise.resolve(weekly)
      return Promise.resolve({ entries: [] })
    })
    mount()

    const failure = await screen.findByTestId('localized-load-failure')
    fireEvent.click(within(failure).getByRole('button'))
    await waitFor(() => expect(screen.getByDisplayValue(ANSWER)).toBeTruthy())
    expect(screen.queryByTestId('localized-load-failure')).toBeNull()
  })
})
