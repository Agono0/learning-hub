/**
 * Two surfaces that draw a read's outcome: the failed read says so, and the empty line waits for an
 * answer.
 *
 * `StudyLogPanel` and `MaxFocusAllowlistEditor` both wrote `data?.rows ?? []` and then drew their
 * "nothing yet" line for the empty array, so a failed read told the reader they had no sessions or
 * no presets. Both now go through `ReadOutcome`, where the failure branch comes first (#6564 - they
 * were the last two surfaces on the older `ReadGate`, which is gone).
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { en as failureWhatEn } from '@learning-hub/core/i18n/catalogs/lanes/failure-what'

const h = vi.hoisted(() => ({ apiGet: vi.fn(), apiSend: vi.fn(async () => ({ ok: true })) }))

vi.mock('@/lib/transport', () => ({ apiGet: h.apiGet, apiSend: h.apiSend }))

import { StudyLogPanel } from '@/components/journal/StudyLogPanel'
import { MaxFocusAllowlistEditor } from '@/components/MaxFocusAllowlistEditor'

function mount(ui: React.ReactElement) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>)
}

beforeEach(() => {
  h.apiGet.mockReset()
  h.apiGet.mockImplementation(async (path: string) => {
    if (String(path).includes('/api/sessions')) throw new Error('Request failed (500)')
    if (String(path).includes('/api/focus/allowlists')) throw new Error('Request failed (500)')
    throw new Error(`unexpected read: ${path}`)
  })
})
afterEach(() => cleanup())

describe('surfaces on ReadOutcome', () => {
  it('StudyLogPanel says the sessions could not be loaded, not that there are none', async () => {
    mount(<StudyLogPanel />)
    const notice = await screen.findByTestId('localized-load-failure')
    expect(notice.textContent).toContain(failureWhatEn['failure.what.studySessions']!)
    expect(screen.queryByText(/No focus sessions yet/)).toBeNull()

    const reads = () =>
      h.apiGet.mock.calls.filter(([p]) => String(p).includes('/api/sessions')).length
    expect(reads()).toBe(1)
    fireEvent.click(within(notice).getByRole('button'))
    await waitFor(() => expect(reads()).toBe(2))
  })

  it('MaxFocusAllowlistEditor says the presets could not be loaded, not that there are none', async () => {
    mount(<MaxFocusAllowlistEditor />)
    const notice = await screen.findByTestId('localized-load-failure')
    expect(notice.textContent).toContain(failureWhatEn['failure.what.allowlistPresets']!)
    expect(screen.queryByText(/No presets yet/)).toBeNull()

    const reads = () =>
      h.apiGet.mock.calls.filter(([p]) => String(p).includes('/api/focus/allowlists')).length
    expect(reads()).toBe(1)
    fireEvent.click(within(notice).getByRole('button'))
    await waitFor(() => expect(reads()).toBe(2))
  })
})
