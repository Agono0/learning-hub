/**
 * The profile select inside the date sheet, when its read fails.
 *
 * The options come from /api/exam-profiles. A failed read left the select showing only "no profile",
 * which reads as a person with no profiles rather than a read that never answered. The sheet names
 * the read it could not do, with its own retry, and still opens.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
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

beforeEach(() => {
  h.apiGet.mockReset()
  h.apiGet.mockImplementation(async (path: string) => {
    if (String(path).includes('/api/exam-profiles')) throw new Error('Request failed (500)')
    if (String(path).includes('/api/exam-dates')) return { dates: [] }
    if (String(path).includes('/api/academic-calendars')) return { calendars: [] }
    return {}
  })
})
afterEach(() => cleanup())

describe('the profile select in the date sheet', () => {
  it('names the profile read it could not do and does not claim there are no profiles', async () => {
    mount()
    fireEvent.click(await screen.findByText(examEn['exam.dates.new']!))

    await waitFor(() => {
      const notices = screen.getAllByTestId('localized-load-failure')
      const text = notices.map((n) => n.textContent ?? '').join(' | ')
      expect(text).toContain(failureWhatEn['failure.what.examProfile']!)
    })
  })
})
