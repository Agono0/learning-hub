/**
 * The two panels whose read only runs once a date is chosen.
 *
 * `ReadinessStudio` drew `<Callout>Could not build the forecast. Check the date and try again.</Callout>`
 * - hardcoded English, no retry. `ExamPrepStudio` drew its own, and printed
 * `(prep.error as Error).message` when cram mode was on, which is whatever the server said. Both
 * reads are `enabled: chosen`, so neither failure branch is reachable until a date is picked, which
 * is why this test drives the picker first.
 *
 * Each draws the shared notice now, with the retry for that read. This mounts the real panels
 * against a stubbed transport; no browser and no Arabic render were run.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { en as failureWhatEn } from '@learning-hub/core/i18n/catalogs/lanes/failure-what'

const h = vi.hoisted(() => ({ apiGet: vi.fn() }))

vi.mock('@/lib/transport', () => ({ apiGet: h.apiGet, apiSend: vi.fn(async () => ({ ok: true })) }))

import { ReadinessStudio } from '@/components/readiness/ReadinessStudio'
import { ExamPrepStudio } from '@/components/exam-prep/ExamPrepStudio'

function mount(ui: React.ReactElement) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>)
}

const pickDate = (value = '2027-01-10') =>
  fireEvent.change(screen.getByLabelText('Or any date'), { target: { value } })

beforeEach(() => {
  h.apiGet.mockReset()
  h.apiGet.mockRejectedValue(new Error('Request failed (500)'))
})

afterEach(() => {
  cleanup()
})

describe('panels whose read waits for a date', () => {
  it('ReadinessStudio names your forecast and retries that read', async () => {
    mount(<ReadinessStudio />)
    pickDate()
    const notice = await screen.findByTestId('localized-load-failure')
    expect(notice.textContent).toContain(failureWhatEn['failure.what.forecast']!)
    expect(notice.textContent).not.toContain('Request failed')
    // The exams list reads the same path without params; count only the forecast's own call.
    const reportReads = () =>
      h.apiGet.mock.calls.filter(([p, params]) => p === '/api/readiness' && params).length
    expect(reportReads()).toBe(1)
    fireEvent.click(within(notice).getByRole('button'))
    await waitFor(() => expect(reportReads()).toBe(2))
  })

  it('ExamPrepStudio names your exam schedule and retries that read', async () => {
    mount(<ExamPrepStudio />)
    fireEvent.click(screen.getByRole('button', { name: 'Advanced' }))
    pickDate()
    const notice = await screen.findByTestId('localized-load-failure')
    expect(notice.textContent).toContain(failureWhatEn['failure.what.examSchedule']!)
    expect(notice.textContent).not.toContain('Request failed')
    const prepReads = () => h.apiGet.mock.calls.filter(([p]) => p === '/api/exam-prep').length
    expect(prepReads()).toBe(1)
    fireEvent.click(within(notice).getByRole('button'))
    await waitFor(() => expect(prepReads()).toBe(2))
  })
})
