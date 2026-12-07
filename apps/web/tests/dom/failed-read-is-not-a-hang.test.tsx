/**
 * A read that failed is not a read still in flight (#5663).
 *
 * `PlatformRuntimePanel` rendered "Reading the headless server..." while `isLoading || !data`, which
 * is also true after the read has failed - a dead server read as a hang. `EmbodiedLearningStudio`
 * handled only `isLoading`, so a failed read fell through to the tabs and every list rendered empty,
 * which reads as "there are no scenarios" rather than "the read did not happen".
 *
 * What this holds for both: the failure is named through the shared `<LoadFailure>`, the loading
 * line is gone, and the retry re-runs the read.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { en as s4 } from '@learning-hub/core/i18n/catalogs/lanes/s4-english-leftovers'

const h = vi.hoisted(() => ({ reads: 0 }))

vi.mock('@/lib/transport', () => ({
  apiGet: async () => {
    h.reads += 1
    throw new Error('server unreachable')
  },
  apiSend: async () => ({}),
  isTimeoutError: () => false,
  HubApiError: class HubApiError extends Error {},
}))

// The DOM config transforms JSX with the classic runtime, so a source module that writes JSX
// without importing React resolves `React` from the global. Next compiles it with the automatic
// runtime, which is why the modules themselves do not carry the import.
;(globalThis as unknown as { React: typeof React }).React = React

import { PlatformRuntimePanel } from '@/components/PlatformRuntimePanel'
import { EmbodiedLearningStudio } from '@/components/EmbodiedLearningStudio'

function renderWithQuery(ui: React.ReactElement) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>)
}

beforeEach(() => {
  h.reads = 0
})

afterEach(cleanup)

describe('a panel whose read failed', () => {
  it('does not read the platform runtime as if it were still loading', async () => {
    renderWithQuery(<PlatformRuntimePanel />)
    const retry = await screen.findByRole('button', { name: s4['s4.el.shared.loadFailure.tryAgain'] })
    expect(screen.queryByText(/Reading the headless server/)).toBeNull()

    const before = h.reads
    retry.click()
    await waitFor(() => expect(h.reads).toBeGreaterThan(before))
  })

  it('does not draw the embodied studio as a studio with no scenarios', async () => {
    renderWithQuery(<EmbodiedLearningStudio />)
    const retry = await screen.findByRole('button', { name: s4['s4.el.shared.loadFailure.tryAgain'] })
    expect(screen.queryByText('Loading…')).toBeNull()
    expect(screen.queryByText('Scenarios')).toBeNull()

    const before = h.reads
    retry.click()
    await waitFor(() => expect(h.reads).toBeGreaterThan(before))
  })
})
