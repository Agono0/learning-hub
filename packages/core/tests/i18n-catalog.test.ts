import { describe, expect, it } from 'vitest'
import {
  CATALOGS,
  SUPPORTED_LOCALES,
  createTranslator,
  directionFor,
  formatMinutes,
  formatNumber,
} from '../src/i18n/index'
import { normalizeForSearch } from '../src/i18n/normalize'
import { LANE_AR, LANE_EN } from '../src/i18n/catalogs/lanes'
import { buildSettingsSearchIndex, searchSettings } from '../src/i18n/settings-search'
import { SETTINGS_REGISTRY } from '../src/settings/registry'

describe('i18n core (I18N-001, LAN-002)', () => {
  it('catalogs have identical key sets across locales', () => {
    const en = Object.keys(CATALOGS.en).sort()
    const ar = Object.keys(CATALOGS.ar).sort()
    expect(ar).toEqual(en)
    // And no empty translations anywhere.
    for (const locale of SUPPORTED_LOCALES) {
      for (const [key, value] of Object.entries(CATALOGS[locale])) {
        expect(value.trim(), `${locale}:${key}`).not.toBe('')
      }
    }
  })

  it('derives direction from the locale (LAN-002)', () => {
    expect(directionFor('ar')).toBe('rtl')
    expect(directionFor('ar-EG')).toBe('rtl')
    expect(directionFor('en')).toBe('ltr')
  })

  it('translates with params and falls back to English, then to the key', () => {
    const arT = createTranslator('ar')
    expect(arT.t('audio.mixer.title')).toBe('مزج الأصوات')
    expect(arT.dir).toBe('rtl')
    expect(arT.t('audio.mixer.replacePrompt', { max: 8, incoming: 'مطر' })).toContain('مطر')
    expect(arT.t('audio.mixer.replacePrompt', { max: 8, incoming: 'مطر' })).toContain('8')
    // Unknown key stays visible (development signal), never blank.
    expect(arT.t('missing.key')).toBe('missing.key')
    // Unknown locale resolves to English.
    expect(createTranslator('fr').t('audio.mixer.title')).toBe('Sound mixer')
  })

  it('every registry label and description resolves in both locales', () => {
    for (const def of SETTINGS_REGISTRY.values()) {
      for (const locale of SUPPORTED_LOCALES) {
        expect(CATALOGS[locale][def.labelKey], `${def.id} label ${locale}`).toBeTruthy()
        expect(CATALOGS[locale][def.descriptionKey], `${def.id} desc ${locale}`).toBeTruthy()
      }
    }
  })

  it('has the 5d-1 numerals keys in both locales and the full catalog count', () => {
    const keys = ['label', 'description', 'auto', 'latn', 'arab', 'audienceNote'].map(
      (k) => `settings.language.numerals.${k}`,
    )
    for (const locale of SUPPORTED_LOCALES) {
      for (const key of keys) expect(CATALOGS[locale][key], `${locale}:${key}`).toBeTruthy()
      // 1241 keys live in en.ts and ar.ts themselves and do not change; new keys go in catalogs/lanes,
      // so this line never conflicts between parallel PRs.
      const lane = locale === 'ar' ? LANE_AR : LANE_EN
      expect(Object.keys(CATALOGS[locale]).length).toBe(1241 + Object.keys(lane).length)
    }
  })

  it('formats numbers and durations with Latin digits in every locale', () => {
    expect(formatNumber(1234.5, 'ar')).toContain('1')
    expect(formatMinutes(75, 'ar')).toBe('1:15')
    expect(formatMinutes(9, 'en')).toBe('0:09')
  })
})

describe('Arabic search normalizer (ARB-001)', () => {
  it('folds diacritics, alef variants, teh marbuta and alef maqsura', () => {
    expect(normalizeForSearch('الْمَذَاكَرَة')).toBe(normalizeForSearch('المذاكره'))
    expect(normalizeForSearch('أمل')).toBe(normalizeForSearch('امل'))
    expect(normalizeForSearch('إقرأ')).toBe(normalizeForSearch('اقرا'))
    expect(normalizeForSearch('موسيقى')).toBe(normalizeForSearch('موسيقي'))
    expect(normalizeForSearch('مـطر')).toBe('مطر')
  })

  it('normalizes Latin case and accents too', () => {
    expect(normalizeForSearch('Résumé  ')).toBe('resume')
  })
})

describe('settings search (SET-002)', () => {
  const index = buildSettingsSearchIndex(SETTINGS_REGISTRY.values())

  it('finds settings by English and Arabic keywords', () => {
    const byArabic = searchSettings(index, 'فيديو')
    expect(byArabic.map((r) => r.id)).toContain('ambient.online-scenes')
    const byEnglish = searchSettings(index, 'volume')
    expect(byEnglish.map((r) => r.id)).toContain('ambient.volume-cap')
  })

  it('matches Arabic regardless of diacritics (rule 3)', () => {
    const withMarks = searchSettings(index, 'المَزامنة')
    const without = searchSettings(index, 'المزامنه')
    expect(withMarks).toEqual(without)
  })

  it('finds the language setting through its Arabic keyword fold', () => {
    expect(searchSettings(index, 'انجليزي').map((r) => r.id)).toContain('language.locale')
  })

  it('empty query returns everything; unknown query returns nothing', () => {
    expect(searchSettings(index, '')).toHaveLength(SETTINGS_REGISTRY.size)
    expect(searchSettings(index, 'zzz-no-such-setting')).toEqual([])
  })
})
