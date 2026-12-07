/**
 * Three class-A surfaces: a read that failed must not be drawn as nothing or as an empty list
 * (#2854). `arena/NemesisPanel` and `arena/ArenaProgressPanel` drew nothing at all on a failed
 * read; `notes/NotePathsStudio` turned the failed page read into `[]` and said "Nothing here yet".
 *
 * Each now draws the app's one load-failure notice, which carries the retry, and the empty state in
 * the studio only renders when the read answered.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

const { get } = vi.hoisted(() => ({ get: vi.fn() }))
vi.mock('@/lib/transport', () => ({ apiGet: get, apiSend: vi.fn(), apiDelete: vi.fn() }))
vi.mock('@/lib/settings-store', () => ({ useStoredSetting: () => 'en' }))
vi.mock('@/lib/active-workspace', () => ({ loadActiveWorkspaceId: async () => 'W1' }))

import { NemesisPanel } from '@/components/arena/NemesisPanel'
import { ArenaProgressPanel } from '@/components/arena/ArenaProgressPanel'
import { NotePathsStudio } from '@/components/notes/NotePathsStudio'

const nemesis = { sampledRuns: 0, cardsSeen: 0, tiers: {}, nemeses: [], redeemed: [] }
const progress = {
  rank: {
    points: 0,
    tier: { key: 'bronze', name: 'Bronze', min: 0 },
    next: null,
    intoTier: 0,
    tierSpan: 1,
    progressPct: 0,
  },
  heatmap: {
    days: [],
    totalRuns: 0,
    activeDays: 0,
    currentStreak: 0,
    longestStreak: 0,
    busiestDay: null,
  },
}

const withQuery = (node: React.ReactElement) => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return <QueryClientProvider client={client}>{node}</QueryClientProvider>
}

afterEach(() => {
  cleanup()
  get.mockReset()
})

describe('arena/NemesisPanel', () => {
  it('draws the failure notice instead of nothing, and the retry reads again', async () => {
    let reads = 0
    let answers = false
    get.mockImplementation(async (path: string) => {
      if (path.startsWith('/api/arena/nemesis')) {
        reads += 1
        if (!answers) throw new Error('boom')
        return nemesis
      }
      return {}
    })
    render(<NemesisPanel />)

    // On main this panel drew nothing at all: no sentence, no button, an empty gap.
    expect(await screen.findByTestId('localized-load-failure')).toBeTruthy()
    const before = reads

    answers = true
    fireEvent.click(screen.getByRole('button', { name: /try again/i }))

    await waitFor(() => expect(screen.getByTestId('arena-nemesis')).toBeTruthy())
    expect(reads).toBeGreaterThan(before)
  })
})

describe('arena/ArenaProgressPanel', () => {
  it('draws the failure notice instead of nothing, and the retry reads again', async () => {
    let reads = 0
    let answers = false
    get.mockImplementation(async (path: string) => {
      if (path.startsWith('/api/arena/progress')) {
        reads += 1
        if (!answers) throw new Error('boom')
        return progress
      }
      return {}
    })
    render(<ArenaProgressPanel />)

    expect(await screen.findByTestId('localized-load-failure')).toBeTruthy()
    const before = reads

    answers = true
    fireEvent.click(screen.getByRole('button', { name: /try again/i }))

    await waitFor(() => expect(screen.getByTestId('arena-progress')).toBeTruthy())
    expect(reads).toBeGreaterThan(before)
  })
})

describe('notes/NotePathsStudio', () => {
  it('does not say "nothing here yet" about pages it never read, and the retry reads again', async () => {
    let reads = 0
    let answers = false
    get.mockImplementation(async (path: string) => {
      if (path.startsWith('/api/pages')) {
        reads += 1
        if (!answers) throw new Error('boom')
        return { pages: [] }
      }
      return {}
    })
    render(withQuery(<NotePathsStudio />))

    expect(await screen.findByTestId('localized-load-failure')).toBeTruthy()
    expect(screen.queryByText('Nothing here yet')).toBeNull()
    const before = reads

    answers = true
    fireEvent.click(screen.getByRole('button', { name: /try again/i }))

    // The read answered and the answer really is empty: now the empty state is the truth.
    await waitFor(() => expect(screen.getByText('Nothing here yet')).toBeTruthy())
    expect(screen.queryByTestId('localized-load-failure')).toBeNull()
    expect(reads).toBeGreaterThan(before)
  })
})
