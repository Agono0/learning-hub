import { describe, expect, it } from 'vitest'
import { LOCALE_INIT_SCRIPT, buildLocaleInitScript, resolveDocumentLocale } from '@/lib/locale-init'
import { LOCALES } from '@learning-hub/core/i18n/locales'

function run(
  stored: Record<string, string>,
  languages: string[] = [],
  script: string = LOCALE_INIT_SCRIPT,
) {
  const html: { lang: string; dir: string; dataset: Record<string, string> } = {
    lang: 'en',
    dir: 'ltr',
    dataset: {},
  }
  const localStorage = { getItem: (k: string) => stored[k] ?? null }
  // The device is passed in, not read from the test runner, so no case depends on the machine.
  new Function('localStorage', 'document', 'navigator', script)(
    localStorage,
    { documentElement: html },
    { languages },
  )
  return html
}
const j = JSON.stringify
// A language tag no manifest ships, so no case here changes when someone adds a real language.
const UNSHIPPED = 'zz-ZZ'

describe('resolveDocumentLocale', () => {
  it('follows the language under auto', () => {
    expect(resolveDocumentLocale('ar', 'auto')).toEqual({ lang: 'ar', dir: 'rtl' })
    expect(resolveDocumentLocale('en', 'auto')).toEqual({ lang: 'en', dir: 'ltr' })
  })
  it('honors an override and falls back on junk', () => {
    expect(resolveDocumentLocale('ar', 'ltr').dir).toBe('ltr')
    expect(resolveDocumentLocale('en', 'rtl').dir).toBe('rtl')
    expect(resolveDocumentLocale('xx', 'bogus')).toEqual({ lang: 'en', dir: 'ltr' })
  })
  it('takes the device language only when nothing is stored', () => {
    expect(resolveDocumentLocale(null, null, ['ar-EG'])).toEqual({ lang: 'ar', dir: 'rtl' })
    expect(resolveDocumentLocale(undefined, null, [UNSHIPPED])).toEqual({ lang: 'en', dir: 'ltr' })
    // A stored choice wins over the device, and a stored junk value is English, not the device.
    expect(resolveDocumentLocale('en', null, ['ar-EG']).lang).toBe('en')
    expect(resolveDocumentLocale('xx', null, ['ar-EG']).lang).toBe('en')
  })
})

describe('LOCALE_INIT_SCRIPT matches the function', () => {
  const cases: Array<[string | null, string | null]> = [
    [null, null],
    ['en', 'auto'],
    ['ar', 'auto'],
    ['ar', 'ltr'],
    ['en', 'rtl'],
    ['ar', null],
    ['xx', null],
  ]
  const devices: string[][] = [
    [],
    ['en-US'],
    ['ar-EG', 'en-US'],
    ['ar_SA'],
    ['fr-FR', 'ar-SA'],
    [UNSHIPPED, 'ar-SA'],
    ['de-DE', 'ja-JP'],
    ['EN-gb', 'ar'],
  ]
  for (const [l, o] of cases) {
    for (const languages of devices) {
      it(`locale=${l} override=${o} device=${languages.join(',') || 'none'}`, () => {
        const stored: Record<string, string> = {}
        if (l) stored['language.locale'] = j(l)
        if (o) stored['language.direction-override'] = j(o)
        const html = run(stored, languages)
        const want = resolveDocumentLocale(l, o, languages)
        expect(html.lang).toBe(want.lang)
        expect(html.dir).toBe(want.dir)
        expect(html.dataset.lhBootDir).toBe(want.dir)
      })
    }
  }
  it('does not throw on corrupt storage', () => {
    expect(() => run({ 'language.locale': '{bad' })).not.toThrow()
  })
  it('does not throw when the device has no language list at all', () => {
    expect(() => run({}, undefined as unknown as string[])).not.toThrow()
  })
})

describe('the script is generated from the manifest', () => {
  it('serves every shipped code, for a stored choice and for a device', () => {
    for (const { code, dir } of LOCALES) {
      expect(run({ 'language.locale': j(code) }).lang).toBe(code)
      expect(run({}, [`${code}-XX`]).lang).toBe(code)
      expect(run({ 'language.locale': j(code) }).dir).toBe(dir)
    }
  })

  // The proof that adding a language needs no edit to the script: a manifest with two made-up
  // languages (qq left to right, qr right to left, neither a real code) is built into a script, and
  // the script and the function agree on it. A script with a hard-coded code or list fails here.
  it('picks up a language added to the manifest with no other change', () => {
    const next = [
      ...LOCALES,
      { code: 'qq', dir: 'ltr' as const },
      { code: 'qr', dir: 'rtl' as const },
    ]
    const script = buildLocaleInitScript(next)
    for (const [stored, languages] of [
      [{ 'language.locale': j('qq') }, []],
      [{ 'language.locale': j('qr') }, []],
      [{}, ['qq-CA', 'en-US']],
      [{}, ['qr-IL']],
      [{}, ['de-DE']],
      [{ 'language.locale': j('qr'), 'language.direction-override': j('ltr') }, []],
    ] as Array<[Record<string, string>, string[]]>) {
      const html = run(stored, languages, script)
      const want = resolveDocumentLocale(
        stored['language.locale'] ? JSON.parse(stored['language.locale']) : null,
        stored['language.direction-override']
          ? JSON.parse(stored['language.direction-override'])
          : null,
        languages,
        next,
      )
      expect(html.lang).toBe(want.lang)
      expect(html.dir).toBe(want.dir)
    }
    expect(run({}, ['qr-IL'], script).dir).toBe('rtl')
    expect(run({}, ['qq-CA'], script).lang).toBe('qq')
  })
})
