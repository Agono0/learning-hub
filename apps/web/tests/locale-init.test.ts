import { describe, expect, it } from 'vitest'
import { LOCALE_INIT_SCRIPT, resolveDocumentLocale } from '@/lib/locale-init'

function run(stored: Record<string, string>) {
  const html: { lang: string; dir: string; dataset: Record<string, string> } = {
    lang: 'en',
    dir: 'ltr',
    dataset: {},
  }
  const localStorage = { getItem: (k: string) => stored[k] ?? null }
  new Function('localStorage', 'document', LOCALE_INIT_SCRIPT)(localStorage, {
    documentElement: html,
  })
  return html
}
const j = JSON.stringify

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
})

describe('LOCALE_INIT_SCRIPT matches the function', () => {
  const cases: Array<[string | null, string | null]> = [
    [null, null],
    ['en', 'auto'],
    ['ar', 'auto'],
    ['ar', 'ltr'],
    ['en', 'rtl'],
    ['ar', null],
  ]
  for (const [l, o] of cases) {
    it(`locale=${l} override=${o}`, () => {
      const stored: Record<string, string> = {}
      if (l) stored['language.locale'] = j(l)
      if (o) stored['language.direction-override'] = j(o)
      const html = run(stored)
      const want = resolveDocumentLocale(l, o)
      expect(html.lang).toBe(want.lang)
      expect(html.dir).toBe(want.dir)
      expect(html.dataset.lhBootDir).toBe(want.dir)
    })
  }
  it('does not throw on corrupt storage', () => {
    expect(() => run({ 'language.locale': '{bad' })).not.toThrow()
  })
})
