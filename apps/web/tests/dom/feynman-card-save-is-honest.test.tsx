/**
 * "Added!" is a claim about the person's deck, so it is only said once the save has landed.
 *
 * The suggested-card row used to say "Added!" the moment it was clicked, whatever happened next. The
 * page's save falls back to a deck only when the deck list answered; when it has not, the save is
 * refused and nothing is written. A row that says "Added!" over a save that did not happen leaves the
 * person believing a card exists that does not.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'

vi.mock('@/lib/use-app-translator', () => ({
  // The two keys this row paints resolve to the words the person sees, so the assertions below pin
  // the catalog key and the sentence together; every other key falls through as itself.
  useAppTranslator: () => ({
    t: (key: string) =>
      ({
        's4m.feynman.card.add': 'Add Card',
        's4m.feynman.card.added': 'Added!',
      })[key] ?? key,
    locale: 'en',
    dir: 'ltr',
  }),
}))
vi.mock('@/motion', async (importOriginal) => {
  const actual = await importOriginal<Record<string, unknown>>()
  return {
    ...actual,
    MotionSurface: ({ children }: { children?: React.ReactNode }) => <>{children}</>,
  }
})

import { FeynmanExplanationCard } from '@/ui/FeynmanExplanationCard'

const report = {
  concept: 'Bayesian updating',
  wordCount: 40,
  sentenceCount: 4,
  syllableCount: 60,
  fleschReadingEase: 60,
  fleschKincaidGradeLevel: 8.1,
  isTwelveYearOldAccessible: false,
  jargonTerms: ['prior'],
  jargonDensity: 4,
  causalMarkerCount: 2,
  causalDensity: 0.5,
  explanatoryDepthScore: 55,
  initialConfidence: 4,
  ioedGap: 20,
  socraticProbes: [],
  suggestedGapCards: [
    { front: 'What moves when evidence arrives?', back: 'The prior.', reason: 'jargonBust', tags: [] },
  ],
  summaryVerdict: 'jargon_heavy' as const,
}

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

describe('the suggested gap-card row', () => {
  it('does not say Added! when the save was refused', async () => {
    const onSave = vi.fn(() => Promise.reject(new Error('no deck to save into')))
    render(<FeynmanExplanationCard report={report} onSaveGapCard={onSave} />)
    fireEvent.click(screen.getByText('Add Card'))
    await waitFor(() => {
      expect(onSave).toHaveBeenCalledTimes(1)
    })
    expect(screen.queryByText('Added!')).toBeNull()
    expect(screen.getByText('Add Card')).toBeTruthy()
  })

  it('says Added! once the save has landed', async () => {
    const onSave = vi.fn(() => Promise.resolve())
    render(<FeynmanExplanationCard report={report} onSaveGapCard={onSave} />)
    fireEvent.click(screen.getByText('Add Card'))
    await waitFor(() => {
      expect(screen.getByText('Added!')).toBeTruthy()
    })
  })
})
