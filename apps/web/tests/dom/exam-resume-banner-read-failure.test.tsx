/**
 * The exam resume offer: a failed read is not "no sitting is open".
 *
 * The banner renders nothing when no sitting is open. It used to render nothing for a failed
 * `GET /api/exam-attempts?running=1` too, so a learner with a timed sitting running on the server
 * lost the only way back to it, with no message and no retry. A failed read now says so.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

const mode = { read: 'fail' as 'fail' | 'none' }
vi.mock('@/lib/transport', () => ({
  apiGet: vi.fn((url?: string) => {
    if (!(url ?? '').startsWith('/api/exam-attempts')) return Promise.resolve({})
    return mode.read === 'fail'
      ? Promise.reject(new Error('HTTP 500: {"error":"boom"}'))
      : Promise.resolve({ sittings: [] })
  }),
  apiSend: vi.fn(() => Promise.resolve({})),
}))

import { ExamResumeBanner } from '@/components/exam-profiles/ExamResumeBanner'
import { apiGet } from '@/lib/transport'

function mount() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <ExamResumeBanner />
    </QueryClientProvider>,
  )
}

beforeEach(() => vi.mocked(apiGet).mockClear())
afterEach(cleanup)

describe('ExamResumeBanner when the read fails', () => {
  it('shows the failure and never the server error text', async () => {
    mode.read = 'fail'
    mount()
    expect(await screen.findByTestId('localized-load-failure')).toBeTruthy()
    expect(document.body.textContent ?? '').not.toContain('boom')
  })

  it('still renders nothing when the read succeeded and no sitting is open', async () => {
    mode.read = 'none'
    const view = mount()
    await waitFor(() =>
      expect(apiGet).toHaveBeenCalledWith(expect.stringContaining('/api/exam-attempts')),
    )
    await new Promise((r) => setTimeout(r, 50))
    expect(view.container.innerHTML).toBe('')
  })
})
