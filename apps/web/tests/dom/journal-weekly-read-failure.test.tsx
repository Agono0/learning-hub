/**
 * The weekly panel drew zeros for a read that never answered.
 *
 * `weekly.data?.totals?.reviews ?? 0` and its neighbours turned a failed `/api/journal/weekly`
 * into "0 reviews, 0 XP, 0 focus minutes, 0 habits" — a week of work presented as a week of
 * nothing. The panel and the week calendar now give way to the shared failure notice, with a
 * retry for that read.
 */
import React from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createAppTranslator } from '@/lib/app-translator'

const transport = vi.hoisted(() => ({ apiGet: vi.fn(), apiSend: vi.fn() }))
vi.mock('@/lib/transport', () => transport)
vi.mock('next/navigation', () => ({ useSearchParams: () => new URLSearchParams('tab=weekly') }))
vi.mock('@/components/TransportPanel', () => ({
  useAiStatus: () => ({ data: { configured: false } }),
}))
vi.mock('@/lib/useGsapReveal', () => ({ useGsapReveal: () => ({ current: null }) }))
vi.mock('@/components/MetacognitiveJournalStudio', () => ({
  MetacognitiveJournalStudio: () => null,
}))
vi.mock('@/lib/write-failure', () => ({
  writeFailureText: () => 'Entry was not saved',
  writeFailureNotice: vi.fn(),
}))

import JournalPage from '../../app/journal/page'

const t = createAppTranslator('en', 'latn')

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

describe('the weekly review', () => {
  it('says it could not be read instead of drawing a week of zeros', async () => {
    transport.apiGet.mockImplementation((url: string) =>
      url.includes('/weekly')
        ? Promise.reject(new Error('Request failed (500)'))
        : Promise.resolve({ entries: [], prompts: [], reflections: [] }),
    )
    mount()
    const failure = await screen.findByTestId('localized-load-failure')
    expect(failure.textContent).toContain(t.t('failure.what.weeklyReview'))
    expect(screen.queryByText(/Weekly review — computed, not remembered/)).toBeNull()
  })
})
