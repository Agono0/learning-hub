/**
 * The estimated completion time (FTE-001, spec 14.98).
 *
 * The cases that decide behaviour: a stated bucket rather than a computed
 * number, the owner's own words per language with no borrowing, and an
 * estimate that disappears everywhere when it is removed.
 */
import { describe, expect, it } from 'vitest'
import {
  TIME_ESTIMATE_BUCKETS,
  TIME_ESTIMATE_MINUTES,
  estimateForWelcome,
  estimateLabel,
  isTimeEstimateBucket,
  readTimeEstimate,
} from '../src/forms/estimate'

const estimate = (
  labels: Record<string, string> = { en: 'About 5 minutes', ar: 'حوالي ٥ دقائق' },
) => readTimeEstimate({ timeEstimate: { bucket: 'five', labels } })!

describe('the setting (FTE-001 rules 1 and 2)', () => {
  it('is one of the stated buckets, not a free number', () => {
    expect(TIME_ESTIMATE_BUCKETS).toEqual(['couple', 'five', 'ten', 'over15'])
    expect(isTimeEstimateBucket('five')).toBe(true)
    expect(isTimeEstimateBucket('7')).toBe(false)
    expect(readTimeEstimate({ timeEstimate: { bucket: '7' } })).toBeNull()
    // The minutes exist to compare buckets, never to render.
    expect(TIME_ESTIMATE_MINUTES.over15).toBeGreaterThan(TIME_ESTIMATE_MINUTES.ten)
  })

  it('reads nothing when the owner removed it', () => {
    expect(readTimeEstimate({})).toBeNull()
    expect(readTimeEstimate({ timeEstimate: null })).toBeNull()
    expect(estimateLabel(null, 'en')).toBeNull()
    expect(estimateForWelcome(null, { language: 'en', closesAt: null })).toBeNull()
  })
})

describe('the words (FTE-001 rules 5 and 6)', () => {
  it('reads the label written for the language and never borrows another', () => {
    const both = estimate()
    expect(estimateLabel(both, 'en')).toBe('About 5 minutes')
    expect(estimateLabel(both, 'ar')).toBe('حوالي ٥ دقائق')
    expect(estimateLabel(both, 'ar-EG')).toBe('حوالي ٥ دقائق')
    expect(estimateLabel(both, 'fr')).toBeNull()

    const englishOnly = estimate({ en: 'About 5 minutes' })
    expect(estimateLabel(englishOnly, 'ar')).toBeNull()
  })
})

describe('where it shows (FTE-001 rules 3, 4 and 7)', () => {
  it('shows on the welcome screen in the reader language', () => {
    expect(estimateForWelcome(estimate(), { language: 'en', closesAt: null })).toBe(
      'About 5 minutes',
    )
    expect(estimateForWelcome(estimate(), { language: 'ar', closesAt: null })).toBe('حوالي ٥ دقائق')
  })

  it('steps aside for a closing date when only one line fits', () => {
    expect(
      estimateForWelcome(estimate(), {
        language: 'en',
        closesAt: '2026-12-01T00:00:00.000Z',
      }),
    ).toBeNull()
    expect(
      estimateForWelcome(estimate(), {
        language: 'en',
        closesAt: '2026-12-01T00:00:00.000Z',
        roomForBoth: true,
      }),
    ).toBe('About 5 minutes')
  })
})
