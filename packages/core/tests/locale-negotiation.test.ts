import { describe, expect, it } from 'vitest'
import {
  fallbackSteps,
  initialLocale,
  matchAcceptLanguage,
  parseAcceptLanguage,
  parseLocaleTag,
  resolveLocale,
} from '../src/i18n/locale-negotiation'

const SUPPORTED = ['en', 'ar', 'ar-EG']

describe('locale tags', () => {
  it('splits language, script, region, variant and keywords', () => {
    expect(parseLocaleTag('ar-EG-u-nu-latn')).toEqual({
      language: 'ar',
      script: undefined,
      region: 'EG',
      variants: [],
      keywords: '-u-nu-latn',
    })
    expect(parseLocaleTag('zh_hant_tw')).toMatchObject({
      language: 'zh',
      script: 'Hant',
      region: 'TW',
    })
    expect(parseLocaleTag('de-DE-1996')).toMatchObject({
      language: 'de',
      region: 'DE',
      variants: ['1996'],
    })
  })

  it('rejects tags that are not well formed', () => {
    for (const bad of ['', 'a', 'english', 'ar--EG', '12', 'ar-EG-'])
      expect(parseLocaleTag(bad)).toBeNull()
  })
})

describe('fallback chain (FMT-005)', () => {
  it('drops variant, country, script, then uses the default', () => {
    expect(fallbackSteps('sr-Latn-RS-1996')).toEqual([
      'sr-Latn-RS-1996',
      'sr-Latn-RS',
      'sr-Latn',
      'sr',
      'en',
    ])
  })

  it('keeps keywords on every step before the default', () => {
    expect(fallbackSteps('ar-EG-u-nu-latn')).toEqual(['ar-EG-u-nu-latn', 'ar-u-nu-latn', 'en'])
  })

  it('a malformed tag gives the default', () => {
    expect(fallbackSteps('???')).toEqual(['en'])
    expect(fallbackSteps('en')).toEqual(['en'])
  })
})

describe('resolution (FMT-005)', () => {
  it('ar-EG-u-nu-latn keeps Egyptian data and Latin digits', () => {
    expect(resolveLocale('ar-EG-u-nu-latn', SUPPORTED)).toEqual({
      requested: 'ar-EG-u-nu-latn',
      valid: 'ar-EG',
      actual: 'ar-EG-u-nu-latn',
      fellBack: false,
    })
  })

  it('falls back to the base language when the country is not supported', () => {
    expect(resolveLocale('ar-SA', SUPPORTED)).toMatchObject({
      valid: 'ar',
      actual: 'ar',
      fellBack: false,
    })
    expect(resolveLocale('ar-SA-u-nu-arab', SUPPORTED)).toMatchObject({
      valid: 'ar',
      actual: 'ar-u-nu-arab',
    })
  })

  it('is case and underscore tolerant', () => {
    expect(resolveLocale('AR_eg', SUPPORTED).valid).toBe('ar-EG')
  })

  it('unsupported locales resolve to English and are flagged for a log', () => {
    expect(resolveLocale('fr-CA', SUPPORTED)).toMatchObject({
      valid: 'en',
      actual: 'en',
      fellBack: true,
    })
    expect(resolveLocale('???', SUPPORTED)).toMatchObject({ valid: 'en', fellBack: true })
  })

  it('English itself is not a fallback', () => {
    expect(resolveLocale('en-GB', SUPPORTED)).toMatchObject({ valid: 'en', fellBack: false })
    expect(resolveLocale('en', SUPPORTED).fellBack).toBe(false)
  })
})

describe('Accept-Language (FMT-006)', () => {
  it('orders by q, keeps header order for ties and drops q=0, wildcards and bad tags', () => {
    expect(parseAcceptLanguage('fr;q=0.5, ar, en;q=0.8, de;q=0, *;q=0.1, x;q=1, ar-EG')).toEqual([
      { tag: 'ar', q: 1 },
      { tag: 'ar-EG', q: 1 },
      { tag: 'en', q: 0.8 },
      { tag: 'fr', q: 0.5 },
    ])
    expect(parseAcceptLanguage('en;q=abc, ar;q=2')).toEqual([])
  })

  it('a header listing ar first gives Arabic', () => {
    expect(matchAcceptLanguage('ar,en;q=0.8', SUPPORTED)).toBe('ar')
    expect(matchAcceptLanguage('ar-EG,ar;q=0.9,en;q=0.5', SUPPORTED)).toBe('ar-EG')
    expect(matchAcceptLanguage('ar-SA,en;q=0.5', SUPPORTED)).toBe('ar')
  })

  it('a supported match beats a closer but unsupported tag', () => {
    expect(matchAcceptLanguage('fr-CA,fr;q=0.9,ar;q=0.8', SUPPORTED)).toBe('ar')
    expect(matchAcceptLanguage('fr-CA,fr;q=0.9', SUPPORTED)).toBe('en')
  })

  it('English first stays English', () => {
    expect(matchAcceptLanguage('en-US,ar;q=0.9', SUPPORTED)).toBe('en')
  })

  it('an empty or odd header gives the default', () => {
    expect(matchAcceptLanguage('', SUPPORTED)).toBe('en')
    expect(matchAcceptLanguage('*', SUPPORTED)).toBe('en')
  })

  it('an explicit choice beats the header on later visits', () => {
    expect(initialLocale('en', 'ar,en;q=0.5', SUPPORTED)).toBe('en')
    expect(initialLocale(null, 'ar,en;q=0.5', SUPPORTED)).toBe('ar')
    expect(initialLocale('xx', 'ar', SUPPORTED)).toBe('ar')
  })
})
