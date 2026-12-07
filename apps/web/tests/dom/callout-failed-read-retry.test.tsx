/**
 * Three panels that drew a failure `<Callout>` with no way to ask again.
 *
 * Each already knew the read had failed (`isError`), said so in a sentence of its own, and stopped
 * there: the only way on was a page reload. They draw the shared notice now, which keeps the
 * sentence the app owns and adds the retry for that one read. The panel-specific sentences are
 * deleted, not kept beside it - each said the same thing the app's sentence says, once the panel
 * supplies its noun:
 *
 * - `MaxFocusSessionHistory` had "Couldn't load Max Focus history" over the app's own sentence.
 * - `PlatformProbePanel` had "The probe could not be answered."
 * - `PublisherInsightsPanel` had "Insights unavailable" / "Your install numbers could not be read
 *   just now." - the app's sentence with the noun "your install numbers" in it.
 *
 * This mounts the real panels against a stubbed transport; no browser and no Arabic render were run.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { en as failureWhatEn } from '@learning-hub/core/i18n/catalogs/lanes/failure-what'

const h = vi.hoisted(() => ({ apiGet: vi.fn() }))

vi.mock('@/lib/transport', () => ({
  apiGet: h.apiGet,
  apiSend: vi.fn(async () => ({ ok: true })),
}))

import { MaxFocusSessionHistory } from '@/components/MaxFocusSessionHistory'
import { PlatformProbePanel } from '@/components/PlatformProbePanel'
import { PublisherInsightsPanel } from '@/components/online/LibraryPanels'

function mount(ui: React.ReactElement) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>)
}

/** How many times one read was issued: the retry belongs to one, not to the panel. */
const reads = (path: string) => h.apiGet.mock.calls.filter(([p]) => p === path).length

beforeEach(() => {
  h.apiGet.mockReset()
})

afterEach(() => {
  cleanup()
})

describe('a Callout that said the read failed now offers the retry', () => {
  it('MaxFocusSessionHistory names your history and retries that read', async () => {
    h.apiGet.mockRejectedValue(new Error('offline'))
    mount(<MaxFocusSessionHistory />)
    const notice = await screen.findByTestId('localized-load-failure')
    expect(notice.textContent).toContain(failureWhatEn['failure.what.history']!)
    expect(reads('/api/focus/max/history')).toBe(1)
    fireEvent.click(within(notice).getByRole('button'))
    await waitFor(() => expect(reads('/api/focus/max/history')).toBe(2))
  })

  it('PlatformProbePanel names the probe result and retries that read', async () => {
    h.apiGet.mockRejectedValue(new Error('offline'))
    mount(<PlatformProbePanel />)
    const notice = await screen.findByTestId('localized-load-failure')
    expect(notice.textContent).toContain(failureWhatEn['failure.what.probeResult']!)
    expect(reads('/api/diagnostics/platform-server')).toBe(1)
    fireEvent.click(within(notice).getByRole('button'))
    await waitFor(() => expect(reads('/api/diagnostics/platform-server')).toBe(2))
  })

  it('PublisherInsightsPanel names your install numbers and retries that read', async () => {
    h.apiGet.mockRejectedValue(new Error('offline'))
    mount(<PublisherInsightsPanel />)
    const notice = await screen.findByTestId('localized-load-failure')
    expect(notice.textContent).toContain(failureWhatEn['failure.what.installNumbers']!)
    expect(reads('/api/online/insights')).toBe(1)
    fireEvent.click(within(notice).getByRole('button'))
    await waitFor(() => expect(reads('/api/online/insights')).toBe(2))
  })
})
