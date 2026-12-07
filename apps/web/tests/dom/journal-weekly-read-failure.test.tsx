/**
 * The weekly read gates both views that draw it.
 *
 * `weekly.data?.totals?.reviews ?? 0` and its neighbours turned a failed `/api/journal/weekly`
 * into "0 reviews, 0 XP, 0 focus minutes, 0 habits" — a week of work presented as a week of
 * nothing. The weekly panel gives way to the shared failure notice, and so does the metacognitive
 * studio, which is handed the same numbers: two treatments for one failed read is how this class
 * comes back.
 */
import React from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createAppTranslator } from '@/lib/app-translator'

const transport = vi.hoisted(() => ({ apiGet: vi.fn(), apiSend: vi.fn() }))
const params = vi.hoisted(() => ({ value: '' }))
vi.mock('@/lib/transport', () => transport)
vi.mock('next/navigation', () => ({ useSearchParams: () => new URLSearchParams(params.value) }))
vi.mock('@/components/TransportPanel', () => ({
  useAiStatus: () => ({ data: { configured: false } }),
}))
vi.mock('@/lib/useGsapReveal', () => ({ useGsapReveal: () => ({ current: null }) }))
vi.mock('@/components/MetacognitiveJournalStudio', () => ({
  MetacognitiveJournalStudio: () => <p>studio</p>,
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

beforeEach(() => {
  transport.apiGet.mockImplementation((url: string) =>
    url.includes('/weekly')
      ? Promise.reject(new Error('Request failed (500)'))
      : Promise.resolve({ entries: [], prompts: [], reflections: [] }),
  )
})
afterEach(() => {
  cleanup()
  vi.clearAllMocks()
  params.value = ''
})

describe('the weekly review', () => {
  it('says it could not be read instead of drawing a week of zeros', async () => {
    params.value = 'tab=weekly'
    mount()
    const failure = await screen.findByTestId('localized-load-failure')
    expect(failure.textContent).toContain(t.t('failure.what.weeklyReview'))
    expect(screen.queryByText(/Weekly review — computed, not remembered/)).toBeNull()
  })
})

describe('the metacognitive view', () => {
  it('gates the studio on the same read instead of handing it a week of zeros', async () => {
    params.value = 'tab=metacognitive'
    mount()
    expect(await screen.findByTestId('localized-load-failure')).toBeTruthy()
    expect(screen.queryByText('studio')).toBeNull()
  })
})
