/**
 * A catch-up read that failed is not "nothing came due".
 *
 * `MissedRemindersCard` never looked at its read's state: it took `data?.plan` and returned null
 * when it was absent, so a read that failed, a read still loading and a plan the server answered
 * with all rendered the same nothing. A person coming back to the app could not tell an empty
 * catch-up from one that never loaded, and there was nothing to press.
 *
 * The failure draws the shared notice now, with the retry for that read. The answered-empty case
 * still renders nothing - that is the card doing its job, and it stays silent.
 *
 * This mounts the real card against a stubbed transport, and renders the failure once in Arabic.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { en as failureWhatEn } from '@learning-hub/core/i18n/catalogs/lanes/failure-what'
import { expectArabicFailure } from '../support/arabic-failure'
import { primeLocale } from '../support/render-in-locale'

const h = vi.hoisted(() => ({ apiGet: vi.fn(), apiSend: vi.fn() }))

vi.mock('@/lib/transport', () => ({ apiGet: h.apiGet, apiSend: h.apiSend }))

import { MissedRemindersCard } from '@/components/reminders/MissedRemindersCard'

const PATH = '/api/reminders/catchup'

function mount() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <MissedRemindersCard />
    </QueryClientProvider>,
  )
}

const reads = () => h.apiGet.mock.calls.filter(([p]) => p === PATH).length

beforeEach(() => {
  h.apiGet.mockReset()
  h.apiSend.mockReset()
})

afterEach(() => {
  cleanup()
})

describe('the missed reminders card', () => {
  it('says the failed catch-up in Arabic, on the rendered text', async () => {
    window.localStorage.setItem('language.locale', JSON.stringify('ar'))
    try {
      h.apiGet.mockRejectedValue(new Error('offline'))
      mount()
      const notice = await screen.findByTestId('localized-load-failure')
      expectArabicFailure(notice, 'reminders catch-up read')
    } finally {
      window.localStorage.removeItem('language.locale')
      primeLocale('en')
    }
  })

  it('says the catch-up could not be read, and retries that read', async () => {
    h.apiGet.mockRejectedValue(new Error('offline'))
    mount()
    const notice = await screen.findByTestId('localized-load-failure')
    expect(notice.textContent).toContain(failureWhatEn['failure.what.reminders']!)
    expect(reads()).toBe(1)
    fireEvent.click(within(notice).getByRole('button'))
    await waitFor(() => expect(reads()).toBe(2))
  })

  it('stays silent for a plan that answered with nothing due', async () => {
    h.apiGet.mockResolvedValue({
      ok: true,
      plan: { empty: true, total: 0, individual: [], group: [] },
    })
    const view = mount()
    await waitFor(() => expect(reads()).toBe(1))
    expect(screen.queryByTestId('localized-load-failure')).toBeNull()
    expect(view.container.textContent).toBe('')
  })
})
