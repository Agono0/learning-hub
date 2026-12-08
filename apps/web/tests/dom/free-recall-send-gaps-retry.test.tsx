/**
 * Free recall, sending the gaps to the bank (#2336).
 *
 * The bank's `add` is idempotent (addEiFactIfNew drops a statement already in the active bank), so
 * a retry after a partial failure does not duplicate facts. What the page got wrong around that:
 * the failure never said so, and a retry that worked left the failure banner on screen because
 * sendGaps never cleared it. The page now clears the failure when a retry starts, and the failure
 * carries a note saying the retry will not add anything twice - a catalog key, so a copy change
 * reaches it and the Arabic surface has it too.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'

const stub = vi.hoisted(() => ({ send: vi.fn() }))

vi.mock('@/lib/transport', async (importOriginal) => {
  const original = await importOriginal<typeof import('@/lib/transport')>()
  return { ...original, apiSend: stub.send }
})
vi.mock('@/lib/use-app-translator', () => ({
  useAppTranslator: () => ({ locale: 'en', dir: 'ltr', t: (key: string) => key }),
}))

import { HubApiError } from '@/lib/transport'
import FreeRecallPage from '../../app/free-recall/page'

const FACTS = [
  {
    statement: 'Mitochondria make most of the cell energy.',
    keyTerms: ['atp'],
    priorKnowledge: 0.5,
  },
  {
    statement: 'Ribosomes build proteins from amino acids.',
    keyTerms: ['rna'],
    priorKnowledge: 0.5,
  },
]

const scoreResponse = {
  report: {
    recallScore: 40,
    band: 'low',
    recalled: 0,
    partial: 0,
    missed: 2,
    units: [],
    intrusions: [],
    feedback: [],
  },
  gaps: [],
  eiFacts: FACTS,
  next: { action: 'retry', reason: 'Try again.' },
  delayMinutes: 30,
  round: 1,
}

let bankCalls: string[]
let failOnBankCall: number | null

beforeEach(() => {
  window.localStorage.clear()
  bankCalls = []
  failOnBankCall = 2
  stub.send.mockReset()
  stub.send.mockImplementation((url: string, _method: string, body: { statement?: string }) => {
    if (url === '/api/free-recall') return Promise.resolve(scoreResponse)
    bankCalls.push(body.statement ?? '')
    if (failOnBankCall === bankCalls.length) {
      return Promise.reject(new HubApiError(503, 'unavailable'))
    }
    return Promise.resolve({ duplicate: false })
  })
})
afterEach(cleanup)

async function reachResult() {
  render(<FreeRecallPage />)
  fireEvent.change(screen.getByLabelText(/s4.el.freeRecall.passageLabel/), {
    target: { value: 'Cells contain organelles. '.repeat(4) },
  })
  fireEvent.click(screen.getByText('s4.el.freeRecall.start'))
  fireEvent.click(screen.getByText('s4.el.freeRecall.hide'))
  fireEvent.change(screen.getByLabelText('s4.el.freeRecall.recallLabel'), {
    target: { value: 'cells have organelles' },
  })
  fireEvent.click(screen.getByText('s4.el.freeRecall.check'))
  return screen.findByText('s4.el.freeRecall.handoff.add')
}

describe('sending the gaps, then retrying after a partial failure', () => {
  it('says the retry is safe, and clears the failure once the retry works', async () => {
    const send = await reachResult()
    fireEvent.click(send)
    const note = await screen.findByTestId('free-recall-retry-note')
    // The note is copy from the catalog, not a sentence typed here; the mocked translator answers
    // with the key, so this asserts the page asks for the key rather than printing its own words.
    expect(note.textContent).toBe('freeRecall.retryNote')
    // The first fact went through before the second failed.
    expect(bankCalls).toEqual([FACTS[0]!.statement, FACTS[1]!.statement])

    fireEvent.click(screen.getByText('s4.el.shared.loadFailure.tryAgain'))
    await waitFor(() => expect(screen.queryByTestId('free-recall-retry-note')).toBeNull())
    // The retry sends every fact again; the server's add drops the one it already has.
    expect(bankCalls).toEqual([
      FACTS[0]!.statement,
      FACTS[1]!.statement,
      FACTS[0]!.statement,
      FACTS[1]!.statement,
    ])
    expect(screen.getByText('s4.el.freeRecall.handoff.sent')).toBeTruthy()
  })
})
