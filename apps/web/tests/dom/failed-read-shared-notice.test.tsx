/**
 * A failed read is not an empty panel, and it is not a sentence you cannot answer.
 *
 * Three panels hand-rolled their own failure line: a bare `<p role="alert">` with no retry, so a
 * read that failed said "could not load" and left the person with nothing to do but reload the
 * page. Each now draws the shared notice, which names the thing that did not load, says what to do
 * and offers the retry for that read. The sentence each panel used to print is gone; the app's one
 * sentence says it, and the panel supplies only the noun.
 *
 * `AudioDigestCard` is the one panel whose old line covered two faults at once: a read that failed
 * and a read that answered with no script. Only the first is retryable, so the second keeps its own
 * sentence and offers no button. That split is the third case here.
 *
 * This mounts the real panels against a stubbed transport; no browser and no Arabic render were run.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { en as failureWhatEn } from '@learning-hub/core/i18n/catalogs/lanes/failure-what'
import { en as weaknessEn } from '@learning-hub/core/i18n/catalogs/lanes/a11-weakness-history'
import { en as studiosEn } from '@learning-hub/core/i18n/catalogs/lanes/s4-ar-studios'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

const h = vi.hoisted(() => ({ apiGet: vi.fn() }))

vi.mock('@/lib/transport', () => ({
  apiGet: h.apiGet,
  apiSend: vi.fn(async () => ({ ok: true })),
}))

import { AudioDigestCard } from '@/components/AudioDigestCard'
import { WeaknessHistoryPanel } from '@/components/WeaknessHistoryPanel'
import { SavedViewsList } from '@/components/tasks/SavedViewsList'

function mount(ui: React.ReactElement) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>)
}

beforeEach(() => {
  h.apiGet.mockReset()
})

afterEach(() => {
  cleanup()
})

describe('a read that failed draws the shared notice and can be asked again', () => {
  it('SavedViewsList names the saved view and retries that read', async () => {
    h.apiGet.mockRejectedValue(new Error('offline'))
    mount(<SavedViewsList activeId={null} onApply={() => {}} />)
    const notice = await screen.findByTestId('localized-load-failure')
    expect(notice.textContent).toContain(failureWhatEn['failure.what.savedView']!)
    expect(h.apiGet).toHaveBeenCalledTimes(1)
    fireEvent.click(within(notice).getByRole('button'))
    await waitFor(() => expect(h.apiGet).toHaveBeenCalledTimes(2))
  })

  it('WeaknessHistoryPanel names the history and retries that read', async () => {
    h.apiGet.mockRejectedValue(new Error('offline'))
    mount(<WeaknessHistoryPanel locale="en" />)
    const notice = await screen.findByTestId('localized-load-failure')
    expect(notice.textContent).toContain(weaknessEn['a11.weaknessHistory.title']!)
    expect(h.apiGet).toHaveBeenCalledTimes(1)
    fireEvent.click(within(notice).getByRole('button'))
    await waitFor(() => expect(h.apiGet).toHaveBeenCalledTimes(2))
  })

  it('AudioDigestCard names the digest and retries that read', async () => {
    h.apiGet.mockRejectedValue(new Error('offline'))
    mount(<AudioDigestCard />)
    const notice = await screen.findByTestId('localized-load-failure')
    expect(notice.textContent).toContain(studiosEn['s4n.commute.digest']!)
    expect(h.apiGet).toHaveBeenCalledTimes(1)
    fireEvent.click(within(notice).getByRole('button'))
    await waitFor(() => expect(h.apiGet).toHaveBeenCalledTimes(2))
  })

  it('AudioDigestCard keeps its own sentence when the read answered without a script', async () => {
    h.apiGet.mockResolvedValue({ ok: true })
    mount(<AudioDigestCard />)
    expect(await screen.findByRole('alert')).toBeTruthy()
    expect(screen.queryByTestId('localized-load-failure')).toBeNull()
  })
})
