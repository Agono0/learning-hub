import { describe, expect, it } from 'vitest'
import { filterQuotes, quoteLanguageOf, type QuoteFilterable } from '../src/quotes'

const rows: (QuoteFilterable & { id: number })[] = [
  {
    id: 1,
    text: 'Small steps add up.',
    author: 'Anon Writer',
    tags: ['habits', 'focus'],
    favorite: true,
    language: 'en',
  },
  {
    id: 2,
    text: 'Quote without a stored language',
    author: 'Old Row',
    tags: ['discipline'],
    favorite: false,
  },
  {
    id: 3,
    text: 'العلم نور',
    author: 'قائل عربي',
    tags: ['focus'],
    favorite: false,
    language: 'ar',
  },
  {
    id: 4,
    text: 'Une citation',
    author: 'Auteur',
    tags: [],
    favorite: true,
    language: 'other',
  },
]

const ids = (list: { id: number }[]) => list.map((r) => r.id)

describe('filterQuotes', () => {
  it('returns every row when no filter is set', () => {
    expect(ids(filterQuotes(rows, {}))).toEqual([1, 2, 3, 4])
    expect(ids(filterQuotes(rows, { tag: 'all', language: 'all', search: '  ' }))).toEqual([
      1, 2, 3, 4,
    ])
  })

  it('filters by one language and keeps order', () => {
    expect(ids(filterQuotes(rows, { language: 'ar' }))).toEqual([3])
    expect(ids(filterQuotes(rows, { language: 'other' }))).toEqual([4])
  })

  it('treats a row with no stored language as English', () => {
    expect(ids(filterQuotes(rows, { language: 'en' }))).toEqual([1, 2])
  })

  it('combines language with tag and favourites', () => {
    expect(ids(filterQuotes(rows, { language: 'en', tag: 'focus' }))).toEqual([1])
    expect(ids(filterQuotes(rows, { favoritesOnly: true }))).toEqual([1, 4])
    expect(ids(filterQuotes(rows, { favoritesOnly: true, language: 'other' }))).toEqual([4])
  })

  it('matches a tag exactly, not as a substring', () => {
    expect(ids(filterQuotes(rows, { tag: 'focu' }))).toEqual([])
    expect(ids(filterQuotes(rows, { tag: 'focus' }))).toEqual([1, 3])
  })

  it('searches text and author, ignoring case and edge spaces', () => {
    expect(ids(filterQuotes(rows, { search: '  SMALL steps ' }))).toEqual([1])
    expect(ids(filterQuotes(rows, { search: 'old row' }))).toEqual([2])
    expect(ids(filterQuotes(rows, { search: 'نور' }))).toEqual([3])
  })

  it('matches nothing for an unknown tag or language', () => {
    expect(filterQuotes(rows, { tag: 'nope' })).toEqual([])
    expect(filterQuotes(rows, { language: 'fr' })).toEqual([])
  })

  it('does not change the rows it is given', () => {
    const copy = rows.map((r) => ({ ...r }))
    filterQuotes(rows, { language: 'ar', favoritesOnly: true })
    expect(rows).toEqual(copy)
  })
})

describe('quoteLanguageOf', () => {
  it('returns the stored language when it is valid', () => {
    expect(quoteLanguageOf({ language: 'ar' })).toBe('ar')
    expect(quoteLanguageOf({ language: 'other' })).toBe('other')
  })

  it('falls back to English for a missing or unknown value', () => {
    expect(quoteLanguageOf({})).toBe('en')
    expect(quoteLanguageOf({ language: null })).toBe('en')
    expect(quoteLanguageOf({ language: 'klingon' })).toBe('en')
  })
})
