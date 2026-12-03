import { describe, expect, it } from 'vitest'
import {
  ARABIC_NORMALIZATION,
  RTL_AUDIT_REFERENCE_LOCALE,
  chromeMirrorsInRtl,
  digitsFor,
  localeChangeLosesNavigationState,
  localeChangeRequiresRestart,
  mediaContentMirrors,
  missingStringFallback,
  normalizationAltersStoredContent,
  parseLocaleNumber,
  partialTranslationReleaseBlocker,
  rawKeysShip,
  storedDateFormat,
  weekStartSource,
} from '../src/platform-rtl'

describe('mirroring and digits', () => {
  it('mirrors chrome only and audits on Arabic (PLAT-522)', () => {
    expect(chromeMirrorsInRtl()).toBe(true)
    expect(mediaContentMirrors()).toBe(false)
    expect(RTL_AUDIT_REFERENCE_LOCALE).toBe('ar')
  })

  it('keeps user digits as entered and codes in Latin (PLAT-523)', () => {
    expect(digitsFor('user-content', 'arabic-indic')).toBe('as-entered')
    expect(digitsFor('ui-counter', 'arabic-indic')).toBe('arabic-indic')
    expect(digitsFor('code-or-id', 'arabic-indic')).toBe('latin')
  })
})

describe('fallback and live changes', () => {
  it('falls back to English without raw keys (PLAT-524)', () => {
    expect(missingStringFallback()).toBe('english')
    expect(rawKeysShip()).toBe(false)
    expect(partialTranslationReleaseBlocker()).toBe(true)
  })

  it('applies locale changes live (PLAT-525)', () => {
    expect(localeChangeRequiresRestart()).toBe(false)
    expect(localeChangeLosesNavigationState()).toBe(false)
  })
})

describe('calendars, collation and numbers', () => {
  it('stores ISO Gregorian and follows locale weeks (PLAT-527)', () => {
    expect(storedDateFormat()).toBe('iso-gregorian')
    expect(weekStartSource()).toBe('locale')
  })

  it('normalizes indexes and queries only (PLAT-528)', () => {
    expect(ARABIC_NORMALIZATION).toEqual(['diacritics', 'alef-forms'])
    expect(normalizationAltersStoredContent()).toBe(false)
  })

  it('parses foreign number formats leniently (PLAT-529 rule 4)', () => {
    expect(parseLocaleNumber('1,234.5')).toBe(1234.5)
    expect(parseLocaleNumber('1,5')).toBe(1.5)
    expect(parseLocaleNumber('١٢٣٤')).toBe(1234)
    expect(parseLocaleNumber('abc')).toBeNull()
  })
})
