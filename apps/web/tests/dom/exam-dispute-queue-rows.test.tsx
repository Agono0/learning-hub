/**
 * The grader's dispute queue, row by row (spec 24.60 ARE-470, 24.74 ARE-554, 24.85 ARE-622).
 *
 * Three defects are pinned here, all of them on the screen rather than in a helper:
 *
 * 1. One draft for the whole queue. `reason`, `outcome` and `credit` were single component-level
 *    states, so a reason typed against one learner's dispute was the reason every row would send.
 * 2. Decide had no confirm and no state check: a row already decided or withdrawn still offered the
 *    button, one press from a refusal.
 * 3. The queue failure was a sentence with nothing to press.
 *
 * Plus the two call-site defects: the first-decision line printed the stored `partially_upheld`
 * token, and the opened date printed `new Date(...).toISOString().slice(0, 10)`.
 *
 * Mounted in Arabic on purpose: a stored token and an ISO slice are Latin either way, so English
 * would let both pass for translated words.
 */
import React from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { createTranslator } from '@learning-hub/core/i18n'
import { en as laneEn } from '@learning-hub/core/i18n/catalogs/lanes/are-disputes'
import { ar as laneAr } from '@learning-hub/core/i18n/catalogs/lanes/are-disputes.ar'

const apiGet = vi.fn(async (_path: string, _params?: unknown) => ({}) as Record<string, unknown>)
const apiSend = vi.fn(async (_path: string, _method: string, _body?: unknown) => ({}))

vi.mock('@/lib/use-app-translator', () => ({
  useAppTranslator: () => createTranslator('ar', { ar: laneAr, en: laneEn }),
}))
vi.mock('@/lib/transport', () => ({
  apiGet: (...args: unknown[]) => apiGet(...(args as [string, unknown])),
  apiSend: (...args: unknown[]) => apiSend(...(args as [string, string, unknown])),
}))

import { ExamDisputeQueue } from '@/components/exam-profiles/ExamDisputeQueue'

function dispute(id: number, over: Record<string, unknown> = {}) {
  return {
    dispute: {
      id,
      attemptId: 100 + id,
      cardId: 7,
      state: 'open',
      reason: `claim ${id}`,
      evidence: [],
      openedBy: 'learner',
      openedAt: Date.UTC(2026, 11, 5, 9, 0, 0),
      creditBefore: 0,
      decisions: [],
      ...over,
    },
    attemptId: 100 + id,
    cardId: 7,
  }
}

function decision(outcome: string) {
  return {
    outcome,
    credit: 0.5,
    creditBefore: 0,
    reason: 'looked at it',
    decidedBy: 'grader-1',
    role: 'grader',
    decidedAt: Date.UTC(2026, 11, 4, 9, 0, 0),
    resultVersionBefore: null,
    resultVersionAfter: null,
  }
}

function mount() {
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <ExamDisputeQueue />
    </QueryClientProvider>,
  )
}

const rows = () => screen.getAllByTestId('exam-dispute-queue-row')
const reasonBox = (row: HTMLElement) => within(row).getAllByRole('textbox')[0]!

beforeEach(() => {
  apiGet.mockReset()
  apiSend.mockReset()
  apiSend.mockResolvedValue({})
})

describe('the dispute queue', () => {
  it('keeps a draft on the row it was typed in', async () => {
    apiGet.mockResolvedValue({ queue: [dispute(1), dispute(2)] })
    mount()
    await waitFor(() => expect(rows()).toHaveLength(2))

    fireEvent.change(reasonBox(rows()[0]!), { target: { value: 'the rubric was wrong' } })

    expect(reasonBox(rows()[0]!).value).toBe('the rubric was wrong')
    expect(reasonBox(rows()[1]!).value).toBe('')
  })

  it('does not offer a decision on a row that is already decided, and says why', async () => {
    apiGet.mockResolvedValue({
      queue: [dispute(3, { state: 'decided', decisions: [decision('upheld')] })],
    })
    mount()
    await waitFor(() => expect(rows()).toHaveLength(1))

    // The reason is filled first: without it the button is disabled for the wrong reason, and the
    // test would pass on the unfixed screen as well.
    fireEvent.change(reasonBox(rows()[0]!), { target: { value: 'still wrong' } })

    const decide = within(rows()[0]!).getByRole('button', {
      name: laneAr['exam.disputeQueue.decide'],
    }) as HTMLButtonElement
    expect(decide.disabled).toBe(true)

    const closedPrefix = laneAr['exam.disputeQueue.closed'].split('{state}')[0]!.trim()
    expect(rows()[0]!.textContent).toContain(closedPrefix)
  })

  it('takes a decision in two presses, and sends the draft of the row it was drawn in', async () => {
    apiGet.mockResolvedValue({ queue: [dispute(4), dispute(5)] })
    mount()
    await waitFor(() => expect(rows()).toHaveLength(2))

    fireEvent.change(reasonBox(rows()[1]!), { target: { value: 'second learner only' } })
    fireEvent.click(
      within(rows()[1]!).getByRole('button', { name: laneAr['exam.disputeQueue.decide'] }),
    )

    expect(apiSend).not.toHaveBeenCalled()
    expect(within(rows()[1]!).getByTestId('exam-dispute-queue-confirm')).toBeTruthy()
    expect(within(rows()[0]!).queryByTestId('exam-dispute-queue-confirm')).toBeNull()

    fireEvent.click(
      within(rows()[1]!).getByRole('button', { name: laneAr['exam.disputeQueue.confirmDecide'] }),
    )

    await waitFor(() => expect(apiSend).toHaveBeenCalledTimes(1))
    const [path, method, body] = apiSend.mock.calls[0] as [string, string, Record<string, unknown>]
    expect(path).toBe('/api/exam-attempts/disputes/5')
    expect(method).toBe('POST')
    expect(body).toMatchObject({
      action: 'decide',
      reason: 'second learner only',
      outcome: 'upheld',
      credit: 1,
    })
  })

  it('offers a retry when the queue itself did not load', async () => {
    apiGet.mockRejectedValueOnce(new Error('offline'))
    apiGet.mockResolvedValue({ queue: [dispute(6)] })
    mount()

    await screen.findByText(laneAr['exam.disputeQueue.failed'])
    fireEvent.click(screen.getByTestId('exam-dispute-queue-retry'))

    await waitFor(() => expect(rows()).toHaveLength(1))
    expect(apiGet).toHaveBeenCalledTimes(2)
  })

  it('prints the first decision as words, not as the stored token', async () => {
    apiGet.mockResolvedValue({
      queue: [dispute(7, { decisions: [decision('partially_upheld')] })],
    })
    mount()
    await waitFor(() => expect(rows()).toHaveLength(1))

    expect(rows()[0]!.textContent).toContain(laneAr['exam.dispute.outcome.partiallyUpheld'])
    expect(rows()[0]!.textContent).not.toContain('partially_upheld')
  })

  it('prints the opened date through the formatter, not as an ISO slice', async () => {
    apiGet.mockResolvedValue({ queue: [dispute(8)] })
    mount()
    await waitFor(() => expect(rows()).toHaveLength(1))

    const text = rows()[0]!.textContent ?? ''
    expect(text).not.toMatch(/\d{4}-\d{2}-\d{2}/)
    expect(text).toContain('2026')
  })
})
