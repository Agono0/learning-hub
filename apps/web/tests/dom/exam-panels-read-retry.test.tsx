/**
 * Two exam panels that reported a failed read with no way to ask again.
 *
 * Both wrote `if (q.isError || !q.data)` and returned one warning Callout, so a read that failed
 * and a read that answered with no body were the same state, said the same sentence, and neither
 * offered a retry. Split: the failure draws the shared notice with the retry for that read, and the
 * answered-with-nothing case keeps the panel's own sentence and no button, because a retry cannot
 * mend it.
 *
 * This mounts the real panels against a stubbed transport; no browser and no Arabic render were run.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { en as failureWhatEn } from '@learning-hub/core/i18n/catalogs/lanes/failure-what'

const h = vi.hoisted(() => ({ apiGet: vi.fn() }))

vi.mock('@/lib/transport', () => ({ apiGet: h.apiGet, apiSend: vi.fn(async () => ({ ok: true })) }))

import { ExamResultView } from '@/components/exam-profiles/ExamResultView'
import { ExamReviewPanel } from '@/components/exam-profiles/ExamReviewPanel'

function mount(ui: React.ReactElement) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>)
}

/**
 * Both panels read the same route, one through params and one through a query string, and the result
 * view reads it twice (the attempt and its certificates). Count each panel's own call shape.
 */
const resultReads = () => h.apiGet.mock.calls.filter(([p]) => p === '/api/exam-attempts').length
const reviewReads = () =>
  h.apiGet.mock.calls.filter(([p]) => String(p).startsWith('/api/exam-attempts?')).length

beforeEach(() => {
  h.apiGet.mockReset()
  h.apiGet.mockRejectedValue(new Error('offline'))
})

afterEach(() => {
  cleanup()
})

describe('exam panels whose read failed', () => {
  it('the result view names your exam result and retries that read', async () => {
    mount(<ExamResultView attemptId={5} />)
    const notice = await screen.findByTestId('localized-load-failure')
    expect(notice.textContent).toContain(failureWhatEn['failure.what.examResult']!)
    expect(resultReads()).toBe(1)
    fireEvent.click(within(notice).getByRole('button'))
    await waitFor(() => expect(resultReads()).toBe(2))
  })

  it('the review panel names your attempt review and retries that read', async () => {
    mount(<ExamReviewPanel attemptId={5} />)
    const notice = await screen.findByTestId('localized-load-failure')
    expect(notice.textContent).toContain(failureWhatEn['failure.what.examReview']!)
    expect(reviewReads()).toBe(1)
    fireEvent.click(within(notice).getByRole('button'))
    await waitFor(() => expect(reviewReads()).toBe(2))
  })
})
