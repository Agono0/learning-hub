/** QTS-603: a quote carries a language, a source line and a rotation, each validated. */
import { describe, expect, it } from 'vitest'
import {
  QUOTE_LANGUAGES,
  QUOTE_ROTATIONS,
  QUOTE_SOURCE_MAX,
  isQuoteLanguage,
  normaliseQuoteRotation,
  normaliseQuoteSource,
} from '../src/quotes'

describe('quote rotation and source', () => {
  it('accepts exactly the three rotations and defaults to daily', () => {
    expect([...QUOTE_ROTATIONS]).toEqual(['daily', 'weekly', 'manual'])
    expect(normaliseQuoteRotation('weekly')).toBe('weekly')
    expect(normaliseQuoteRotation(' MANUAL ')).toBe('manual')
    expect(normaliseQuoteRotation('hourly')).toBe('daily')
    expect(normaliseQuoteRotation(null)).toBe('daily')
  })

  it('accepts exactly the three languages', () => {
    expect([...QUOTE_LANGUAGES]).toEqual(['en', 'ar', 'other'])
    expect(isQuoteLanguage('ar')).toBe(true)
    expect(isQuoteLanguage('fr')).toBe(false)
    expect(isQuoteLanguage(undefined)).toBe(false)
  })

  it('trims a source, caps it at 200 and keeps an empty one null', () => {
    expect(QUOTE_SOURCE_MAX).toBe(200)
    expect(normaliseQuoteSource('  Meditations, book 5  ')).toBe('Meditations, book 5')
    expect(normaliseQuoteSource('   ')).toBeNull()
    expect(normaliseQuoteSource('x'.repeat(250))).toHaveLength(200)
  })
})
