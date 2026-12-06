/**
 * The study-session preview: what the headline says about freshness, and what a failed Start says.
 *
 * Two defects on the studio (spec l7 study session):
 *
 * 1. The Start failure was the one sentence in the component that did not come from the catalog.
 *    `setStartError('Could not check the list. Preview again and try once more.')` put an English
 *    literal inside an Arabic screen at the moment the reader pressed the button that begins the
 *    session.
 * 2. The headline's "as of" was the ISO string cut at the sixteenth character with a space where the
 *    T was: an ISO slice in Latin digits beside a count that already went through the translator's
 *    number arguments.
 *
 * Mounted in Arabic, because an English literal and an ISO slice both read as Latin text and would
 * pass for translated words in English.
 */
import React from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { createTranslator } from '@learning-hub/core/i18n'
import { en as laneEn } from '@learning-hub/core/i18n/catalogs/lanes/l7-review-flow'
import { ar as laneAr } from '@learning-hub/core/i18n/catalogs/lanes/l7-review-flow.ar'
import { en as captureEn } from '@learning-hub/core/i18n/catalogs/lanes/cap-i18n'

/** The funnel bucket the preview counts, whose label the catalog spells. */
const DEST_DECK = captureEn['capture.i18n.voice.destDeck']

const apiGet = vi.fn(async (_path: string, _params?: unknown) => ({}) as Record<string, unknown>)

vi.mock('@/lib/use-app-translator', () => ({
  useAppTranslator: () => createTranslator('ar', { ar: laneAr, en: laneEn }),
}))
vi.mock('@/lib/transport', () => ({
  apiGet: (...args: unknown[]) => apiGet(...(args as [string, unknown])),
}))

import { StudySessionStudio } from '@/components/study-session/StudySessionStudio'

const dto = {
  ok: true,
  asOf: '2026-12-05T04:54:00.000Z',
  scanned: 40,
  excluded: { suspended: 1, buried: 0, unreadableDue: 0 },
  funnel: [{ key: DEST_DECK, label: DEST_DECK, count: 40 }],
  matched: 12,
  selected: 12,
  truncated: false,
  noRecallEstimate: 0,
  decaySource: { custom: 0, default: 12 },
  fingerprint: 'fp-1',
  cards: [
    {
      id: 1,
      deckId: 2,
      deck: 'Biology',
      label: 'Card one',
      state: 2,
      lapses: 0,
      due: '2026-12-05T00:00:00.000Z',
      dueInDays: 0,
      recall: 0.8,
      tags: [],
    },
  ],
  startHref: '/review?session=fp-1',
  assumptions: [],
  note: '',
}

function mount() {
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <StudySessionStudio />
    </QueryClientProvider>,
  )
}

beforeEach(() => {
  apiGet.mockReset()
  let previews = 0
  apiGet.mockImplementation(async (path: string) => {
    if (path === '/api/decks') return { decks: [] }
    if (path === '/api/study-session/preview') {
      previews += 1
      if (previews === 1) return dto
      throw new Error('offline')
    }
    return { selections: [], saved: [], items: [], ok: true }
  })
})

describe('the study-session preview', () => {
  it('prints the "as of" through the formatter, not as an ISO slice', async () => {
    mount()
    fireEvent.submit(screen.getByTestId('session-preview').closest('form')!)

    const headline = await screen.findByTestId('session-headline')
    expect(headline.textContent).not.toMatch(/\d{4}-\d{2}-\d{2}/)
    expect(headline.textContent).toContain('2026')
  })

  it('says a failed Start in the reader\u2019s language, not in English', async () => {
    mount()
    fireEvent.submit(screen.getByTestId('session-preview').closest('form')!)
    await screen.findByTestId('session-headline')

    fireEvent.click(screen.getByTestId('session-start'))

    const error = await screen.findByTestId('session-start-error')
    await waitFor(() =>
      expect(error.textContent).toContain(laneAr['l7.study.startError'].slice(0, 20)),
    )
    expect(error.textContent).not.toContain('Could not check the list')
  })
})
