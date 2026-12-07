/**
 * The counters section tells you what today has not recorded yet (#5660, S3-51).
 *
 * `TrackingReminderDialog` was built for this surface and nothing opened it: the untracked set was
 * computed by nobody and the dialog had no way in. The affordance now lives in the counters section
 * header and it is honest in both directions - it appears only when an active counter has no entry
 * for the day, and it is gone once the last one is logged.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'

import { en as laneEn } from '@learning-hub/core/i18n/catalogs/lanes/tasks-panels'

import { SimpleCounters } from '@/components/tasks/SimpleCounters'

const DAY = '2026-12-07'
// The app's own sentences, imported rather than typed: a test that pins copy asserts the catalog.
const REMIND = laneEn['taskspanels.remind-me-label']!
const DIALOG_TITLE = laneEn['taskspanels.trackreminder.title']!

let logsFor: Record<number, { day: string; count: number }[]>
let posted: string[]

function json(body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: { 'content-type': 'application/json' },
  })
}

beforeEach(() => {
  logsFor = { 1: [{ day: DAY, count: 2 }], 2: [] }
  posted = []
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input)
      if (init?.method === 'POST' && url.includes('/increment')) {
        posted.push(url)
        logsFor[2] = [{ day: DAY, count: 1 }]
        return json({ ok: true })
      }
      if (url.includes('?all=1')) {
        return json({
          counters: [
            { id: 1, label: 'Water', color: null, archived: false },
            { id: 2, label: 'Pages', color: null, archived: false },
          ],
        })
      }
      const id = Number(url.split('/').pop())
      return json({
        counter: { id, label: id === 1 ? 'Water' : 'Pages', color: null, archived: false },
        logs: logsFor[id] ?? [],
      })
    }),
  )
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

function mount() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <SimpleCounters today={DAY} />
    </QueryClientProvider>,
  )
}

describe('the counters tracking reminder', () => {
  it('opens the dialog with only the counters today has not recorded', async () => {
    mount()
    fireEvent.click(await screen.findByLabelText(REMIND))
    const dialog = await screen.findByRole('dialog')
    expect(within(dialog).getByText(DIALOG_TITLE)).toBeTruthy()
    expect(within(dialog).getByText('Pages')).toBeTruthy()
    expect(within(dialog).queryByText('Water')).toBeNull()
  })

  it('records the tap and then stops asking', async () => {
    mount()
    fireEvent.click(await screen.findByLabelText(REMIND))
    const dialog = await screen.findByRole('dialog')
    fireEvent.click(within(dialog).getByRole('button', { name: 'Log one Pages' }))
    await waitFor(() => expect(posted).toHaveLength(1))
    expect(posted[0]).toContain('/api/tasks-counters/2/increment')
    await waitFor(() => expect(screen.queryByLabelText(REMIND)).toBeNull())
  })

  it('offers nothing when every active counter is logged', async () => {
    logsFor[2] = [{ day: DAY, count: 1 }]
    mount()
    await waitFor(() => expect(fetch).toHaveBeenCalled())
    await new Promise((r) => setTimeout(r, 30))
    expect(screen.queryByLabelText(REMIND)).toBeNull()
  })

  it('offers nothing before the day key is read (SSR-safe)', async () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    render(
      <QueryClientProvider client={client}>
        <SimpleCounters today={null} />
      </QueryClientProvider>,
    )
    await waitFor(() => expect(fetch).toHaveBeenCalled())
    expect(screen.queryByLabelText(REMIND)).toBeNull()
  })
})
