/**
 * The daily goal's cap line (spec 10.110 DGT-002), in both languages.
 *
 * `l11b.goal.capLine` is a plural on `goal`, and the row used to call it with { done, cap }, so the
 * argument the message reads was never supplied: the line rendered the literal "{goal}" instead of the
 * daily limit, in English and in Arabic. The proof here is the rendered sentence, not a green tick.
 */
import React from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'

const capState = {
  ok: true,
  dayKey: '2026-03-01',
  goal: 20,
  done: 20,
  progress: {
    mode: 'cap' as const,
    goal: 20,
    done: 20,
    percent: 100,
    met: true,
    capDecided: true,
  },
  suggestion: null,
}

vi.mock('@/lib/transport', () => ({
  apiGet: () => Promise.resolve(capState),
  apiSend: () => Promise.resolve({}),
}))

let locale = 'en'
vi.mock('@/lib/settings-store', () => ({
  useStoredSetting: () => locale,
}))

import { DailyGoalRow } from '@/components/decks/DailyGoalRow'

beforeEach(() => {
  vi.clearAllMocks()
  locale = 'en'
})

describe('the daily goal cap line', () => {
  it('names the daily limit instead of leaving the placeholder in English', async () => {
    render(<DailyGoalRow deckId={1} />)
    const line = await screen.findByText(/daily limit/)
    expect(line.textContent).not.toContain('{goal}')
    expect(line.textContent).toContain('20')
  })

  it('names the daily limit in Arabic too', async () => {
    locale = 'ar'
    render(<DailyGoalRow deckId={1} />)
    const line = await screen.findByText(/حدّك اليومي/)
    expect(line.textContent).not.toContain('{goal}')
  })
})
