import { describe, expect, it } from 'vitest'
import {
  CATALOGS,
  SUPPORTED_LOCALES,
  createTranslator,
  formatMessage,
  localeChain,
  pseudoLocalize,
  validateMessage,
} from '../src/i18n/index'

describe('locale fallback chain (FMT-005)', () => {
  it('orders tag, base language, English without duplicates', () => {
    expect(localeChain('ar-EG')).toEqual(['ar-EG', 'ar', 'en'])
    expect(localeChain('en')).toEqual(['en'])
    expect(localeChain('en-GB')).toEqual(['en-GB', 'en'])
    expect(localeChain('AR')).toEqual(['AR', 'ar', 'en'])
  })

  it('the translator resolves a regional tag to its base catalog, unknown tags to English', () => {
    expect(createTranslator('ar-EG').locale).toBe('ar')
    expect(createTranslator('ar-EG').dir).toBe('rtl')
    expect(createTranslator('fr').locale).toBe('en')
    const key = 'settings.language.locale.label'
    expect(createTranslator('ar-EG').t(key)).toBe(CATALOGS.ar[key])
    expect(createTranslator('fr').t(key)).toBe(CATALOGS.en[key])
    expect(createTranslator('fr').t('no.such.key')).toBe('no.such.key')
  })
})

describe('pseudo-locale (I18N-008)', () => {
  it('accents letters, pads, and keeps params and plural syntax', () => {
    const out = pseudoLocalize('Save {name}')
    expect(out).toContain('{name}')
    expect(out).not.toContain('Save')
    expect(out.length).toBeGreaterThan('Save {name}'.length)
    const plural = '{n, plural, one {# card} other {# cards}}'
    expect(pseudoLocalize(plural)).toContain(plural)
  })

  it('a pseudo-localized template still renders through the formatter', () => {
    expect(formatMessage(pseudoLocalize('Hello {name}'), { name: 'Sam' }, 'en')).toContain('Sam')
  })
})

describe('catalog message validity (FMT-007)', () => {
  it('every shipped template is syntactically valid for its locale', () => {
    for (const locale of SUPPORTED_LOCALES) {
      for (const [key, value] of Object.entries(CATALOGS[locale])) {
        expect(validateMessage(locale, value), `${locale}:${key}`).toEqual([])
      }
    }
  })
})
