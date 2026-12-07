/**
 * The academic calendars list, when its read fails.
 *
 * `ExamDatesStudio` drew `exam.cal.empty` - "no academic calendars" - for any empty list, including
 * the empty list a failed read produces. That is a statement about the reader's own calendars made
 * from a read that never arrived. The panel names the read now, retries it, and holds the empty
 * line back until a read has actually answered.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { en as failureWhatEn } from '@learning-hub/core/i18n/catalogs/lanes/failure-what'
import { en as examEn } from '@learning-hub/core/i18n/catalogs/lanes/l8-platform-a11y'

const h = vi.hoisted(() => ({ apiGet: vi.fn(), apiSend: vi.fn(async () => ({ ok: true })) }))

vi.mock('@/lib/transport', () => ({ apiGet: h.apiGet, apiSend: h.apiSend }))
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}))

import { ExamDatesStudio } from '@/components/exam-profiles/ExamDatesStudio'

function mount() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <ExamDatesStudio />
    </QueryClientProvider>,
  )
}

const calendarReads = () =>
  h.apiGet.mock.calls.filter(([p]) => String(p).includes('/api/academic-calendars')).length

beforeEach(() => {
  h.apiGet.mockReset()
  h.apiGet.mockImplementation(async (path: string) => {
    if (String(path).includes('/api/academic-calendars')) throw new Error('Request failed (500)')
    if (String(path).includes('/api/exam-dates')) return { dates: [] }
    if (String(path).includes('/api/exam-profiles')) return { profiles: [] }
    return {}
  })
})
afterEach(() => cleanup())

describe('the academic calendars list', () => {
  it('names the calendars it could not read and does not claim there are none', async () => {
    mount()

    const notice = await screen.findByTestId('localized-load-failure')
    expect(notice.textContent).toContain(failureWhatEn['failure.what.examCalendars']!)
    expect(notice.textContent).not.toContain('Request failed')
    expect(screen.queryByText(examEn['exam.cal.empty']!)).toBeNull()

    expect(calendarReads()).toBe(1)
    fireEvent.click(within(notice).getByRole('button'))
    await waitFor(() => expect(calendarReads()).toBe(2))
  })
})
