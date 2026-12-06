/**
 * /curriculum: a failed exam read must not offer the "set exam" form.
 *
 * `POST /api/curriculum/exam {action:'set'}` is a plain insert (no upsert). The form used to show
 * whenever the plan was missing, which includes a read that failed, so a person with an exam saved
 * could save a second one. A failed read now shows the failure with a retry, and only a read that
 * succeeded with no exam shows the form.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

vi.mock('next/navigation', () => ({
  useSearchParams: () => new URLSearchParams(''),
  useRouter: () => ({ push: () => {}, replace: () => {}, back: () => {}, prefetch: () => {} }),
  usePathname: () => '/curriculum',
}))

const mode = { exam: 'fail' as 'fail' | 'none' }
const apiSend = vi.fn(() => Promise.resolve({ ok: true }))
vi.mock('@/lib/transport', () => ({
  apiGet: vi.fn((url: string) => {
    if (url === '/api/curriculum/exam') {
      return mode.exam === 'fail'
        ? Promise.reject(new Error('HTTP 500: {"error":"boom"}'))
        : Promise.resolve({ exam: null, plan: null })
    }
    return Promise.resolve({
      tracks: [],
      courses: [],
      skills: [],
      radar: null,
      recommendations: [],
      sources: [],
    })
  }),
  apiSend: (...a: unknown[]) => (apiSend as (...x: unknown[]) => unknown)(...a),
}))

import CurriculumPage from '../../app/curriculum/page'

const SET_BUTTON = 'Set exam date'

function mount() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={client}>
      <CurriculumPage />
    </QueryClientProvider>,
  )
}

beforeEach(() => apiSend.mockClear())
afterEach(cleanup)

describe('/curriculum exam panel', () => {
  it('shows the failure, not the set-exam form, when the exam read fails', async () => {
    mode.exam = 'fail'
    mount()
    expect(await screen.findByTestId('localized-load-failure')).toBeTruthy()
    expect(screen.queryByText(SET_BUTTON)).toBeNull()
    expect(document.body.textContent ?? '').not.toContain('boom')
    expect(apiSend).not.toHaveBeenCalled()
  })

  it('still shows the form when the read succeeded and there is no exam', async () => {
    mode.exam = 'none'
    mount()
    await waitFor(() => expect(screen.getByText(SET_BUTTON)).toBeTruthy())
    expect(screen.queryByTestId('localized-load-failure')).toBeNull()
  })
})
