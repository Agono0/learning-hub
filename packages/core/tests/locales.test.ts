import { describe, expect, it } from 'vitest'
import { SETTINGS_REGISTRY } from '../src/settings/registry'
import { CATALOGS, CATALOG_LOADERS, ensureCatalog } from '../src/i18n/catalogs/registry'
import { directionFor, isSupportedLocale, SUPPORTED_LOCALES } from '../src/i18n'
import { LOCALES, LOCALE_CODES, deviceLocale, findLocale, localeDirection } from '../src/i18n/locales'

describe('the locale manifest', () => {
  it('is well formed: en first, unique base-language codes, a direction and a coverage mode', () => {
    expect(LOCALES[0]!.code).toBe('en')
    const codes = LOCALES.map((l) => l.code)
    expect(new Set(codes).size).toBe(codes.length)
    for (const l of LOCALES) {
      // The pre-paint script serializes these codes, so the shape is what keeps it safe.
      expect(l.code).toMatch(/^[a-z]{2,3}$/)
      expect(['ltr', 'rtl']).toContain(l.dir)
      expect(['complete', 'partial']).toContain(l.coverage)
      expect(l.nativeName.trim()).not.toBe('')
    }
  })

  it('has a catalog loader for every non-English locale and no loader without a locale', () => {
    const withLoaders = LOCALE_CODES.filter((c) => c !== 'en').sort()
    expect(Object.keys(CATALOG_LOADERS).sort()).toEqual(withLoaders)
  })

  it('is the one list: the registry, SUPPORTED_LOCALES and the settings enum all follow it', () => {
    expect([...SUPPORTED_LOCALES]).toEqual([...LOCALE_CODES])
    for (const code of LOCALE_CODES) expect(CATALOGS[code]).toBeDefined()
    expect(SETTINGS_REGISTRY.get('language.locale')!.options).toEqual([...LOCALE_CODES])
  })
})

describe('direction from the manifest', () => {
  it('reads Arabic as rtl, English as ltr, and a language the app does not ship as ltr', () => {
    expect(directionFor('ar')).toBe('rtl')
    expect(directionFor('ar-EG')).toBe('rtl')
    expect(directionFor('en-GB')).toBe('ltr')
    expect(localeDirection('he')).toBe('ltr')
    expect(findLocale('ar-SA')?.code).toBe('ar')
    expect(isSupportedLocale('he')).toBe(false)
  })
})

describe('deviceLocale', () => {
  const shipped = ['en', 'ar', 'fr', 'he']
  it('takes the first shipped language in the device order, down each tag fallback chain', () => {
    expect(deviceLocale(['ar-EG', 'en-US'], shipped)).toBe('ar')
    expect(deviceLocale(['fr-CA', 'en-US'], shipped)).toBe('fr')
    expect(deviceLocale(['de-DE', 'fr-FR'], shipped)).toBe('fr')
    expect(deviceLocale(['en-US', 'ar'], shipped)).toBe('en')
  })
  it('falls back to English when nothing shipped is asked for, or the list is empty', () => {
    expect(deviceLocale(['de-DE', 'ja-JP'], shipped)).toBe('en')
    expect(deviceLocale([], shipped)).toBe('en')
    expect(deviceLocale(['fr-FR'], ['en', 'ar'])).toBe('en')
  })
  it('uses the shipped manifest by default', () => {
    expect(deviceLocale(['ar-SA'])).toBe('ar')
    expect(deviceLocale(['fr-FR'])).toBe(LOCALE_CODES.includes('fr' as never) ? 'fr' : 'en')
  })
})

describe('ensureCatalog', () => {
  it('loads a shipped locale and reports false for one that does not ship', async () => {
    expect(await ensureCatalog('ar')).toBe(true)
    expect(await ensureCatalog('ar-EG')).toBe(true)
    expect(await ensureCatalog('zz')).toBe(false)
  })
})
