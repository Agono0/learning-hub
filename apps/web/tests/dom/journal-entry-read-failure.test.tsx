/**
 * The daily entry form opened as a blank day when the day's own read failed.
 *
 * The form is prefilled from `GET /api/journal?from=…`, and the prefill effect returns early when
 * that read has no data, so a failure left mood null and the three texts empty. The save then posts
 * all four fields, and `upsertJournalEntry` writes every field it receives: `null` and `''` are
 * values, not "leave it alone". A save in that state replaced the day's mood, small wins, gratitude
 * and worry dump with the empty defaults.
 *
 * Two guards, because the write has two ways in. The form is not offered while the read has failed,
 * and the save sends only the fields whose value came from a read that answered - which is what
 * protects the metacognitive composer, a path that is reachable in that state.
 */
import React from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createAppTranslator } from '@/lib/app-translator'

const h = vi.hoisted(() => ({
  apiGet: vi.fn(),
  apiSend: vi.fn(async () => ({ created: false, xpAwarded: 0 })),
  params: { current: new URLSearchParams('') },
}))

vi.mock('@/lib/transport', () => ({ apiGet: h.apiGet, apiSend: h.apiSend }))
vi.mock('next/navigation', () => ({ useSearchParams: () => h.params.current }))
vi.mock('@/components/TransportPanel', () => ({
  useAiStatus: () => ({ data: { configured: false } }),
}))
vi.mock('@/lib/useGsapReveal', () => ({ useGsapReveal: () => ({ current: null }) }))
vi.mock('@/components/MetacognitiveJournalStudio', () => ({
  MetacognitiveJournalStudio: ({
    onSaveToJournal,
  }: {
    onSaveToJournal: (text: string) => Promise<void>
  }) => (
    <button type="button" onClick={() => void onSaveToJournal('an insight').catch(() => {})}>
      send the insight to the journal
    </button>
  ),
}))
vi.mock('@/lib/write-failure', () => ({
  writeFailureText: () => 'Entry was not saved',
  writeFailureNotice: vi.fn(),
}))

import JournalPage from '../../app/journal/page'

const t = createAppTranslator('en', 'latn')

/** Everything answers except the day's own entry read, which is the read under test. */
function failOnlyTheEntry(): void {
  h.apiGet.mockImplementation((url: string) => {
    if (url.startsWith('/api/journal?')) return Promise.reject(new Error('Request failed (500)'))
    return Promise.resolve({ entries: [], prompts: [], reflections: [], days: [] })
  })
}

function mount() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={client}>
      <JournalPage />
    </QueryClientProvider>,
  )
  return client
}

beforeEach(() => {
  h.params.current = new URLSearchParams('')
})

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

describe("the day's entry", () => {
  it('is not offered as a blank day when the read failed', async () => {
    h.params.current = new URLSearchParams('tab=daily')
    failOnlyTheEntry()
    mount()

    const failure = await screen.findByTestId('localized-load-failure')
    expect(failure.textContent).toContain(t.t('failure.what.entry'))
    expect(screen.queryByText('Save entry')).toBeNull()
    expect(screen.queryByPlaceholderText(/Small wins/)).toBeNull()
  })

  it('writes only the text it owns when the composer saves while the read has failed', async () => {
    h.params.current = new URLSearchParams('tab=metacognitive')
    failOnlyTheEntry()
    const client = mount()

    // The composer is reachable before the read settles, so the click waits for the read to have
    // failed: that is the state the guard is about.
    await waitFor(() =>
      expect(
        client
          .getQueryCache()
          .findAll()
          .some((q) => q.state.status === 'error'),
      ).toBe(true),
    )
    fireEvent.click(await screen.findByText('send the insight to the journal'))
    await waitFor(() => expect(h.apiSend).toHaveBeenCalled())

    const body = h.apiSend.mock.calls[0][2] as Record<string, unknown>
    expect(body.smallWins).toBe('an insight')
    // The other three are the empty defaults a failed read left behind: sending them would replace
    // what the day holds.
    expect('mood' in body).toBe(false)
    expect('gratitude' in body).toBe(false)
    expect('worryDump' in body).toBe(false)
  })

  it('draws the form, unchanged, when the read answers', async () => {
    h.params.current = new URLSearchParams('tab=daily')
    mount()

    await waitFor(() => expect(screen.getByText('Save entry')).toBeTruthy())
    expect(screen.queryByTestId('localized-load-failure')).toBeNull()
    expect(screen.getByPlaceholderText(/Small wins/)).toBeTruthy()
  })
})
