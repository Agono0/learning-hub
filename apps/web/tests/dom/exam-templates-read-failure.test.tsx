/**
 * The exam-content template list, when its read fails.
 *
 * The empty sentence for that list is already gated on the data, so a failed read drew the section
 * with nothing in it and no sentence at all. It names the read now, with the retry.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { en as failureWhat } from '@learning-hub/core/i18n/catalogs/lanes/failure-what'

const h = vi.hoisted(() => ({ apiGet: vi.fn(), apiSend: vi.fn(async () => ({ ok: true })) }))

vi.mock('@/lib/transport', () => ({ apiGet: h.apiGet, apiSend: h.apiSend }))
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}))

import { ExamProfilesStudio } from '@/components/exam-profiles/ExamProfilesStudio'

function mount() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <ExamProfilesStudio />
    </QueryClientProvider>,
  )
}

beforeEach(() => {
  h.apiGet.mockReset()
  h.apiGet.mockImplementation(async (path: string) => {
    if (String(path).includes('/api/exam-profiles/templates')) {
      throw new Error('HTTP 500: {"error":"boom"}')
    }
    if (String(path).includes('/api/exam-profiles')) {
      return { profiles: [{ id: 7, version: 1, nameEn: 'Midterm', nameAr: 'نصفي' }] }
    }
    return {}
  })
})
afterEach(() => cleanup())

describe('the exam-content template list when the read failed', () => {
  it('names the template read instead of drawing an empty section', async () => {
    mount()
    await waitFor(() => {
      const text = (document.body.textContent ?? '').toString()
      expect(text).toContain(failureWhat['failure.what.examTemplates']!)
    })
    expect(document.body.textContent ?? '').not.toContain('boom')
  })
})
