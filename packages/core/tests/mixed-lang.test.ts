import { describe, expect, it } from 'vitest'
import {
  MAJORITY_SHARE,
  detectLanguage,
  foldForSpan,
  hyphenationFor,
  languageFor,
  scriptShare,
  tagParagraphs,
  voiceFor,
} from '../src/reading/mixed-lang'

describe('detection (VRT-005 rules 1 and 6)', () => {
  it('tags Arabic, Persian and Urdu apart by the letters they add', () => {
    expect(detectLanguage('هذا كتاب عربي')).toBe('ar')
    expect(detectLanguage('این کتاب پدر من است')).toBe('fa')
    expect(detectLanguage('یہ کتاب ہے')).toBe('ur')
  })

  it('tags Hebrew and Latin paragraphs', () => {
    expect(detectLanguage('זה ספר')).toBe('he')
    expect(detectLanguage('this is a book')).toBe('en')
  })

  it('returns nothing for a paragraph with no letters instead of guessing', () => {
    expect(detectLanguage('1234 -- 5678')).toBeNull()
    expect(detectLanguage('')).toBeNull()
    expect(scriptShare('1234').script).toBeNull()
  })

  it('returns nothing when no script is the majority', () => {
    expect(scriptShare('abc عرب').share).toBeLessThan(MAJORITY_SHARE)
    expect(detectLanguage('abc عرب')).toBeNull()
  })
})

describe('override (VRT-005 rule 2)', () => {
  it('lets the reader name a language the detector cannot see', () => {
    expect(languageFor('1234', 'ar')).toBe('ar')
    expect(languageFor('هذا كتاب', 'fr')).toBe('fr')
  })

  it('falls back to detection when the override is empty', () => {
    expect(languageFor('هذا كتاب', '')).toBe('ar')
    expect(languageFor('هذا كتاب', null)).toBe('ar')
  })
})

describe('voice (VRT-005 rule 3)', () => {
  it('picks an installed voice for the paragraph language', () => {
    expect(voiceFor('ar', ['en-US', 'ar-EG'])).toBe('ar-EG')
    expect(voiceFor('ar-EG', ['en-US', 'ar-EG'])).toBe('ar-EG')
  })

  it('reports a missing voice instead of substituting another language', () => {
    expect(voiceFor('ar', ['en-US'])).toBeNull()
    expect(voiceFor(null, ['en-US', 'ar-EG'])).toBeNull()
  })
})

describe('fold and hyphenation per span (VRT-005 rules 4 and 5)', () => {
  it('folds Arabic script with the Arabic fold and Latin with case folding', () => {
    expect(foldForSpan('الكِتَاب', 'ar')).toBe('الكتاب')
    expect(foldForSpan('Book', 'en')).toBe('book')
    expect(foldForSpan('  a   b ', null)).toBe('a b')
  })

  it('gives an untagged paragraph no hyphenation rather than English hyphenation', () => {
    expect(hyphenationFor(null, ['en', 'ar'])).toBeNull()
    expect(hyphenationFor('ar-EG', ['en', 'ar'])).toBe('ar')
    expect(hyphenationFor('fr', ['en', 'ar'])).toBeNull()
  })
})

describe('paragraph tags', () => {
  it('keeps every paragraph, including the untagged ones, at its own offset', () => {
    const text = 'هذا كتاب\n1234\nthis is a book'
    const spans = tagParagraphs(text)
    expect(spans.map((span) => span.tag)).toEqual(['ar', null, 'en'])
    expect(text.slice(spans[1]!.start, spans[1]!.start + spans[1]!.text.length)).toBe('1234')
  })

  it('applies an override by paragraph index', () => {
    const spans = tagParagraphs('1234\n5678', new Map([[1, 'ar']]))
    expect(spans.map((span) => span.tag)).toEqual([null, 'ar'])
  })
})
