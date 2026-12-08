/**
 * A card's history that did not load says so, and the retry reads again (#3953).
 *
 * Before this, the read's failure was flattened into a fixed sentence with no way to try it
 * again: the panel said "Could not load the history." and the person had to reload the card. The
 * error now reaches the shared <LoadFailure>, which names what did not load and offers the read
 * back, so this test drives the failure and then the retry rather than the sentence alone.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { buildHistory, summarizeHistory, type ReviewEvent } from '@learning-hub/core/stats/history'

const apiGet = vi.fn()
vi.mock('../../src/lib/transport', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../src/lib/transport')>()
  return {
    ...actual,
    apiGet: (...args: unknown[]) => (apiGet as (...a: unknown[]) => unknown)(...args),
  }
})
vi.mock('../../src/lib/settings-store', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../src/lib/settings-store')>()
  return {
    ...actual,
    useStoredSetting: (key: string) => (key === 'language.locale' ? 'en' : undefined),
  }
})

import { CardHistory } from '../../src/components/cards/CardHistory'

const events: ReviewEvent[] = [
  {
    id: 1,
    rating: 3,
    state: 2,
    elapsedDays: 9,
    scheduledDays: 20,
    timeMs: 7_400,
    reviewedAt: '2026-11-05T09:12:00.000Z',
  },
]

const page = () => {
  const rows = buildHistory(events, new Set())
  return { limit: 20, offset: 0, total: rows.length, hasMore: false, rows, summary: summarizeHistory(rows) }
}

beforeEach(() => {
  apiGet.mockReset()
})

afterEach(cleanup)

describe('a card history that failed to read', () => {
  it('names what did not load and reads it again when the person asks', async () => {
    apiGet.mockRejectedValueOnce(new Error('boom')).mockResolvedValue(page())
    render(<CardHistory cardId={7} />)
    fireEvent.click(screen.getByRole('button', { name: /Review history/i }))

    const retry = await screen.findByRole('button', { name: /Try again/i })
    expect(screen.getByText(/Couldn.t load your history/i)).toBeTruthy()
    expect(apiGet).toHaveBeenCalledTimes(1)

    fireEvent.click(retry)
    await waitFor(() => expect(apiGet).toHaveBeenCalledTimes(2))
    // The read that failed is the read the retry runs: the history is there and the notice is gone.
    await waitFor(() => expect(screen.queryByRole('button', { name: /Try again/i })).toBeNull())
    expect(screen.getByText(/2026-11-05 09:12/)).toBeTruthy()
  })
})
