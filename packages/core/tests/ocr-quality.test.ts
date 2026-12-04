import { describe, expect, it } from 'vitest'
import {
  ALWAYS_OFFERED_LANGUAGES,
  HIGH_CONFIDENCE,
  MEDIUM_CONFIDENCE,
  bandCounts,
  bandFor,
  bandLabelKey,
  defaultLanguage,
  languageChoices,
  lowConfidencePages,
  needsSecondRun,
  offersLanguageChange,
  pageBands,
} from '../src/ocr/quality'

describe('TLR-005 confidence and language', () => {
  it('rule 1: the three bands are cut at the stated means', () => {
    expect(bandFor(HIGH_CONFIDENCE)).toBe('high')
    expect(bandFor(1)).toBe('high')
    expect(bandFor(MEDIUM_CONFIDENCE)).toBe('medium')
    expect(bandFor(HIGH_CONFIDENCE - 0.01)).toBe('medium')
    expect(bandFor(MEDIUM_CONFIDENCE - 0.01)).toBe('low')
    expect(bandFor(0)).toBe('low')
  })

  it('rule 1: a page with no reading is low, not high', () => {
    expect(bandFor(null)).toBe('low')
    expect(bandFor(undefined)).toBe('low')
    expect(bandFor(Number.NaN)).toBe('low')
  })

  it('rule 2: low pages are named with a count', () => {
    const pages = [
      { pageId: 'p1', confidence: 0.9 },
      { pageId: 'p2', confidence: 0.3 },
      { pageId: 'p3', confidence: null },
      { pageId: 'p4', confidence: 0.7 },
    ]
    expect(lowConfidencePages(pages)).toEqual(['p2', 'p3'])
    expect(bandCounts(pages)).toEqual({ high: 1, medium: 1, low: 2 })
    expect(pageBands(pages).map((p) => p.band)).toEqual(['high', 'low', 'low', 'medium'])
  })

  it('rule 7: the only statement is a band, never a percentage', () => {
    for (const band of ['high', 'medium', 'low'] as const) {
      const key = bandLabelKey(band)
      expect(key).toBe(`read.ocr.confidence.${band}`)
      expect(key).not.toMatch(/\d/)
      expect(key).not.toContain('%')
    }
  })

  it('rule 3: Arabic and English are always offered, device language first', () => {
    expect(languageChoices('ar-EG')).toEqual(['ar', 'en'])
    expect(languageChoices('en-US')).toEqual(['en', 'ar'])
    expect(languageChoices('fr')).toEqual(['fr', 'ar', 'en'])
    expect(languageChoices('')).toEqual([...ALWAYS_OFFERED_LANGUAGES])
    expect(defaultLanguage('ar-EG')).toBe('ar')
    expect(defaultLanguage('')).toBe('ar')
  })

  it('rule 5: a low band offers a language change and a good one does not', () => {
    expect(offersLanguageChange('low')).toBe(true)
    expect(offersLanguageChange('medium')).toBe(false)
    expect(offersLanguageChange('high')).toBe(false)
  })

  it('rule 4: mixed Arabic and Latin on one page need one run', () => {
    expect(needsSecondRun()).toBe(false)
  })
})
