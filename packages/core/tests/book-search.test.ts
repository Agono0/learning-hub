import { describe, expect, it } from 'vitest'
import {
  BOOK_SEARCH_HITS_PER_UNIT,
  BOOK_SEARCH_MAX_LISTED,
  cleanBookQuery,
  findBookMatches,
  searchBook,
  type BookSearchUnit,
} from '../src/reading/book-search'

const unit = (ordinal: number, text: string, title = `Chapter ${ordinal + 1}`): BookSearchUnit => ({ ordinal, title, text })

describe('matching', () => {
  it('finds every non-overlapping match, in order', () => {
    const text = 'one two one two one'
    const found = findBookMatches(text, 'one')
    expect(found.map((m) => text.slice(m.start, m.end))).toEqual(['one', 'one', 'one'])
    expect(found.map((m) => m.start)).toEqual([0, 8, 16])
  })
  it('folds case for Latin text', () => {
    expect(findBookMatches('Learning HUB', 'hub')).toHaveLength(1)
  })
  it('finds a vocalized word from the bare word and highlights its marks', () => {
    const text = 'قَالَ الْمُعَلِّمُ كِتَابًا جَدِيدًا'
    const [m] = findBookMatches(text, 'المعلم')
    expect(text.slice(m!.start, m!.end)).toBe('الْمُعَلِّمُ')
  })
  it('ignores tatweel and folds alef forms', () => {
    expect(findBookMatches('كتـــاب الأَوَّل', 'كتاب')).toHaveLength(1)
    expect(findBookMatches('الأول', 'الاول')).toHaveLength(1)
  })
  it('finds nothing for an empty or mark-only query', () => {
    expect(findBookMatches('abc', '')).toEqual([])
    expect(findBookMatches('قَالَ', 'َ')).toEqual([])
  })
})

describe('query cleaning', () => {
  it('collapses whitespace, trims and caps the length', () => {
    expect(cleanBookQuery('  a \n  b  ')).toBe('a b')
    expect(cleanBookQuery('x'.repeat(500))).toHaveLength(200)
  })
})

describe('searching a book', () => {
  it('groups hits by chapter with a snippet and exact offsets', () => {
    const units = [unit(0, 'Intro text without it.'), unit(1, 'Fractions are parts of a whole. A fraction has a numerator.'), unit(2, 'No match here.')]
    const result = searchBook(units, 'fraction')
    expect(result.total).toBe(2)
    expect(result.groups.map((g) => g.ordinal)).toEqual([1])
    const [a, b] = result.groups[0]!.hits
    expect(a!.snippet.slice(a!.matchStart, a!.matchEnd)).toBe('Fraction')
    expect(b!.snippet.slice(b!.matchStart, b!.matchEnd)).toBe('fraction')
    expect(result.truncated).toBe(false)
  })
  it('keeps the snippet on one line without moving the match', () => {
    const result = searchBook([unit(0, 'line one\nthe word target\nline three')], 'target')
    const hit = result.groups[0]!.hits[0]!
    expect(hit.snippet).not.toMatch(/[\n\r\t]/)
    expect(hit.snippet.slice(hit.matchStart, hit.matchEnd)).toBe('target')
  })
  it('reports the true total when a unit lists fewer hits than it holds', () => {
    const many = 'ab '.repeat(BOOK_SEARCH_HITS_PER_UNIT + 5)
    const result = searchBook([unit(0, many)], 'ab')
    expect(result.total).toBe(BOOK_SEARCH_HITS_PER_UNIT + 5)
    expect(result.groups[0]!.count).toBe(BOOK_SEARCH_HITS_PER_UNIT + 5)
    expect(result.groups[0]!.hits).toHaveLength(BOOK_SEARCH_HITS_PER_UNIT)
    expect(result.truncated).toBe(true)
  })
  it('caps the whole list but not the count', () => {
    const units = Array.from({ length: 30 }, (_, i) => unit(i, 'ab '.repeat(15)))
    const result = searchBook(units, 'ab')
    expect(result.total).toBe(450)
    expect(result.groups.reduce((n, g) => n + g.hits.length, 0)).toBeLessThanOrEqual(BOOK_SEARCH_MAX_LISTED)
    expect(result.truncated).toBe(true)
  })
  it('returns nothing for a blank query', () => {
    expect(searchBook([unit(0, 'text')], '   ')).toEqual({ query: '', total: 0, groups: [], truncated: false })
  })
  it('searches Arabic page text of a fixed book by page ordinal', () => {
    const result = searchBook([unit(0, 'الوحدة الأولى: الكُسُور العشرية', 'صفحة 1'), unit(1, 'تدريب')], 'الكسور')
    expect(result.groups).toHaveLength(1)
    expect(result.groups[0]!.ordinal).toBe(0)
    const hit = result.groups[0]!.hits[0]!
    expect(hit.snippet.slice(hit.matchStart, hit.matchEnd)).toBe('الكُسُور')
  })
})
