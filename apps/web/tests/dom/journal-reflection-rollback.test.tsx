import React from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import JournalPage from '../../app/journal/page'

const transport = vi.hoisted(() => ({ apiGet: vi.fn(), apiSend: vi.fn() }))
vi.mock('@/lib/transport', () => transport)
vi.mock('next/navigation', () => ({ useSearchParams: () => new URLSearchParams('') }))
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
    <button
      onClick={() => {
        void onSaveToJournal('New reflection').catch(() => {})
      }}
    >
      Save reflection
    </button>
  ),
}))
vi.mock('@/lib/write-failure', () => ({
  writeFailureText: () => 'Entry was not saved',
  writeFailureNotice: vi.fn(),
}))
afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

describe('journal reflection rollback (#3196 lead 8)', () => {
  it('restores the previous entry and announces a failed reflection save', async () => {
    const today = new Date().toLocaleDateString('en-CA')
    transport.apiGet.mockImplementation((url: string) =>
      Promise.resolve(
        url.includes('/weekly')
          ? { totals: { reviews: 0, focusMinutes: 0, habitsDone: 0 }, prompts: [] }
          : url.includes('/reflections')
            ? { prompts: [], reflections: [] }
            : {
                entries: [
                  {
                    id: 1,
                    date: today,
                    mood: null,
                    smallWins: 'Previous entry',
                    gratitude: '',
                    worryDump: '',
                  },
                ],
              },
      ),
    )
    transport.apiSend.mockRejectedValue(new Error('offline'))
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    render(
      <QueryClientProvider client={client}>
        <JournalPage />
      </QueryClientProvider>,
    )
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 30))
    })
    await act(async () => {
      fireEvent.click(screen.getByText('Save reflection'))
      await Promise.resolve()
    })
    expect(transport.apiSend).toHaveBeenCalledTimes(1)
    expect(transport.apiSend.mock.calls[0][2].smallWins).toBe('Previous entry\n\nNew reflection')
    // The failure must be announced in the view that initiated the save.
    await screen.findByRole('alert')
    fireEvent.click(screen.getByRole('button', { name: 'Daily Entry' }))
    expect(await screen.findByDisplayValue('Previous entry')).toBeTruthy()
    expect(screen.queryByDisplayValue('Previous entry\n\nNew reflection')).toBeNull()
  })
})
