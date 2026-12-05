/**
 * A site in more than one language (MSL-001/MSL-002, spec 14.121).
 *
 * Three honesty rules: the switcher offers only what the current page really
 * has, the primary language is the fallback rather than a redirect, and the
 * gap list counts published pages only and lets a languageless page leave.
 */
import { describe, expect, it } from 'vitest'
import {
  gapsAreClear,
  languageOwnName,
  resolvePageForLanguage,
  switcherFor,
  translationGaps,
  type LocalizedPage,
} from '../src/sites'

const pages: LocalizedPage[] = [
  { pageId: 'en-home', language: 'en', counterpartPageId: 'ar-home', published: true },
  { pageId: 'ar-home', language: 'ar', counterpartPageId: 'en-home', published: true },
  // Only in English, and not translated yet.
  { pageId: 'en-prices', language: 'en', published: true },
  // A photo page: languageless by nature.
  { pageId: 'en-gallery', language: 'en', published: true, noTranslationNeeded: true },
  // A draft: not a gap a visitor can fall into.
  { pageId: 'en-draft', language: 'en', published: false },
]

describe('the switcher (MSL-001 rule 2)', () => {
  it('lists languages in their own names, current first', () => {
    const options = switcherFor(pages[0], pages, ['en', 'ar'])
    expect(options.map((o) => o.name)).toEqual(['English', 'العربية'])
    expect(options[0]).toEqual({
      language: 'en',
      name: 'English',
      state: 'current',
      pageId: 'en-home',
    })
  })

  it('leads to the counterpart when the page has one', () => {
    const options = switcherFor(pages[0], pages, ['en', 'ar'])
    expect(options[1]).toEqual({
      language: 'ar',
      name: 'العربية',
      state: 'available',
      pageId: 'ar-home',
    })
  })

  it('marks a missing counterpart as unavailable instead of sending the visitor home', () => {
    const options = switcherFor(pages[2], pages, ['en', 'ar'])
    expect(options[1]).toEqual({
      language: 'ar',
      name: 'العربية',
      state: 'not_available',
      pageId: null,
    })
  })

  it('falls back to the code when we have no name for a language', () => {
    expect(languageOwnName('xx')).toBe('xx')
    expect(languageOwnName('ar-EG')).toBe('العربية')
  })
})

describe('the primary fallback (rule 3)', () => {
  it('serves the counterpart when it exists', () => {
    expect(
      resolvePageForLanguage({
        page: pages[0],
        pages,
        language: 'ar',
        primaryLanguage: 'en',
      }),
    ).toEqual({ pageId: 'ar-home', language: 'ar', fallback: false })
  })

  it('serves the page we have, and says it fell back, rather than redirecting', () => {
    expect(
      resolvePageForLanguage({
        page: pages[2],
        pages,
        language: 'ar',
        primaryLanguage: 'en',
      }),
    ).toEqual({ pageId: 'en-prices', language: 'en', fallback: true })
  })
})

describe('the gap list (MSL-002)', () => {
  it('names published pages with no counterpart, and only those', () => {
    const gaps = translationGaps(pages, ['en', 'ar'], 'en')
    expect(gaps).toHaveLength(1)
    expect(gaps[0].language).toBe('ar')
    expect(gaps[0].name).toBe('العربية')
    // The prices page is missing; the gallery is marked as needing none; the
    // draft is not a gap; the home page has its counterpart.
    expect(gaps[0].pages).toEqual(['en-prices'])
  })

  it('is clear once every published page has a counterpart or a mark', () => {
    const done = pages.filter((p) => p.pageId !== 'en-prices')
    expect(gapsAreClear(translationGaps(done, ['en', 'ar'], 'en'))).toBe(true)
  })

  it('says nothing for a site with one language', () => {
    expect(translationGaps(pages, ['en'], 'en')).toEqual([])
  })
})
