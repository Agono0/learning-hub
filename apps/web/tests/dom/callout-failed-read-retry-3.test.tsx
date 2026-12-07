/**
 * Two more Callouts that reported a failed read without offering the retry.
 *
 * `focus/SessionReportPanel` drew its *empty* sentence ("nothing to report") as the body of a
 * failure Callout, so a read that never answered claimed there was nothing in it. `GoalQuotePins`
 * printed whatever the server said - `(failure as Error).message` - in a Callout whose title was
 * hardcoded English, and it mixed a failed read with a pin that did not save under one line.
 *
 * Both draw the shared notice for the read now, with the retry for that read. `GoalQuotePins` keeps
 * a separate line for the write, and that line is a sentence rather than the transport's words.
 *
 * This mounts the real panels against a stubbed transport; no browser and no Arabic render were run.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { en as failureWhatEn } from '@learning-hub/core/i18n/catalogs/lanes/failure-what'
import { en as focusEn } from '@learning-hub/core/i18n/catalogs/lanes/c4b-focus-long'

const h = vi.hoisted(() => ({ apiGet: vi.fn(), apiSend: vi.fn() }))

vi.mock('@/lib/transport', () => ({ apiGet: h.apiGet, apiSend: h.apiSend }))

import { SessionReportPanel } from '@/components/focus/SessionReportPanel'
import { GoalQuotePins } from '@/components/quotes/GoalQuotePins'

function mount(ui: React.ReactElement) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>)
}

const reads = (path: string) => h.apiGet.mock.calls.filter(([p]) => p === path).length

beforeEach(() => {
  h.apiGet.mockReset()
  h.apiSend.mockReset()
  h.apiGet.mockRejectedValue(new Error('Request failed (500)'))
})

afterEach(() => {
  cleanup()
})

describe('a failed read inside a Callout', () => {
  it('SessionReportPanel says the report could not be read, not that it is empty', async () => {
    mount(<SessionReportPanel />)
    const notice = await screen.findByTestId('localized-load-failure')
    expect(notice.textContent).toContain(focusEn['c4b.long.report']!)
    expect(screen.queryByText(focusEn['c4b.long.empty']!)).toBeNull()
    expect(reads('/api/focus')).toBe(1)
    fireEvent.click(within(notice).getByRole('button'))
    await waitFor(() => expect(reads('/api/focus')).toBe(2))
  })

  it('GoalQuotePins names your pinned quotes and retries that read', async () => {
    mount(<GoalQuotePins goalId={1} />)
    const notice = await screen.findByTestId('localized-load-failure')
    expect(notice.textContent).toContain(failureWhatEn['failure.what.pinnedQuotes']!)
    // The old line printed the server's own words; the notice never does.
    expect(notice.textContent).not.toContain('Request failed')
    expect(reads('/api/goals/1/quotes')).toBe(1)
    fireEvent.click(within(notice).getByRole('button'))
    await waitFor(() => expect(reads('/api/goals/1/quotes')).toBe(2))
  })
})
