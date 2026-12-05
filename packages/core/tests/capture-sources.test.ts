/** CaptureSourceRecord library and bibliography (spec 17.29, REF-001 to REF-004). */
import { describe, expect, it } from 'vitest'
import {
  bibtexKey,
  findCaptureDuplicates,
  formatApa,
  formatBibliography,
  formatBibtex,
  formatMla,
  formatRis,
  isValidIsbn,
  metadataKey,
  searchSources,
  sortSources,
  urlKey,
  validateSource,
  type CaptureSourceRecord,
} from '../src/capture/sources'

const src = (id: number, over: Partial<CaptureSourceRecord> = {}): CaptureSourceRecord => ({
  id,
  kind: 'article',
  title: `Title ${id}`,
  authors: [],
  year: null,
  url: null,
  publisher: null,
  container: null,
  doi: null,
  isbn: null,
  pages: null,
  captureIds: [],
  ...over,
})

describe('urlKey', () => {
  it('drops www, fragment, tracking params, trailing slash and sorts the rest', () => {
    expect(urlKey('https://WWW.Example.com/a/?utm_source=x&b=2&a=1#frag')).toBe(
      'example.com/a?a=1&b=2',
    )
  })
  it('treats http and https as the same page', () => {
    expect(urlKey('http://a.org/x')).toBe(urlKey('https://a.org/x'))
  })
  it('returns null for text that is not an http url', () => {
    expect(urlKey('hello')).toBeNull()
    expect(urlKey('ftp://a.org')).toBeNull()
    expect(urlKey(null)).toBeNull()
  })
})

describe('findCaptureDuplicates (REF-001 rule 5)', () => {
  it('groups by url key', () => {
    const d = findCaptureDuplicates([
      src(1, { url: 'https://a.org/p?utm_medium=z' }),
      src(2, { url: 'http://www.a.org/p/' }),
      src(3, { url: 'https://a.org/q' }),
    ])
    expect(d).toEqual([{ key: 'url:a.org/p', ids: [1, 2] }])
  })
  it('groups by doi even when urls differ, and by isbn', () => {
    const d = findCaptureDuplicates([
      src(1, { doi: '10.1000/xyz', url: 'https://a.org/1' }),
      src(2, { doi: 'https://doi.org/10.1000/XYZ', url: 'https://b.org/2' }),
      src(3, { isbn: '978-0-306-40615-7' }),
      src(4, { isbn: '9780306406157' }),
    ])
    expect(d.map((g) => g.ids)).toEqual([
      [1, 2],
      [3, 4],
    ])
  })
  it('groups by title, family name and year when there is no url', () => {
    const a = src(1, { title: 'Deep Work!', authors: ['Newport, Cal'], year: 2016 })
    const b = src(2, { title: 'deep  work', authors: ['Newport, C.'], year: 2016 })
    const c = src(3, { title: 'deep work', authors: ['Newport, Cal'], year: 2017 })
    expect(metadataKey(a)).toBe(metadataKey(b))
    expect(findCaptureDuplicates([a, b, c])).toEqual([
      { key: `meta:${metadataKey(a)}`, ids: [1, 2] },
    ])
  })
  it('ignores sources with neither title nor url', () => {
    expect(findCaptureDuplicates([src(1, { title: ' ' }), src(2, { title: '' })])).toEqual([])
  })
})

describe('sortSources and searchSources (REF-001 rule 4)', () => {
  const list = [
    src(1, { title: 'B', authors: ['Zed, A'], year: 2020 }),
    src(2, { title: 'A', authors: ['Abe, B'], year: 2010 }),
    src(3, { title: 'C', authors: [], year: null }),
  ]
  it('sorts by author with missing last', () => {
    expect(sortSources(list, 'author').map((s) => s.id)).toEqual([2, 1, 3])
    expect(sortSources(list, 'author', 'desc').map((s) => s.id)).toEqual([1, 2, 3])
  })
  it('sorts by year with unknown years last in both directions', () => {
    expect(sortSources(list, 'year').map((s) => s.id)).toEqual([2, 1, 3])
    expect(sortSources(list, 'year', 'desc').map((s) => s.id)).toEqual([1, 2, 3])
  })
  it('sorts by title and does not mutate its input', () => {
    const copy = [...list]
    expect(sortSources(list, 'title').map((s) => s.id)).toEqual([2, 1, 3])
    expect(list).toEqual(copy)
  })
  it('searches every word across fields', () => {
    expect(searchSources(list, 'abe a').map((s) => s.id)).toEqual([2])
    expect(searchSources(list, '').length).toBe(3)
    expect(searchSources(list, 'nothing')).toEqual([])
  })
})

describe('validateSource', () => {
  it('reports every problem', () => {
    expect(validateSource({ title: ' ', year: 99, url: 'nope', doi: 'x', isbn: '123' })).toEqual([
      'no-title',
      'bad-year',
      'bad-url',
      'bad-doi',
      'bad-isbn',
    ])
  })
  it('accepts a good source', () => {
    expect(
      validateSource({
        title: 'T',
        year: 2020,
        url: 'https://a.org',
        doi: '10.1000/abc',
        isbn: '0-306-40615-2',
      }),
    ).toEqual([])
  })
  it('checks isbn digits', () => {
    expect(isValidIsbn('0-306-40615-2')).toBe(true)
    expect(isValidIsbn('0-306-40615-3')).toBe(false)
    expect(isValidIsbn('978-0-306-40615-7')).toBe(true)
    expect(isValidIsbn('097522980X')).toBe(true)
  })
})

describe('APA (REF-002)', () => {
  it('formats an article with two authors', () => {
    const s = src(1, {
      title: 'Spaced repetition and recall',
      authors: ['Smith, Jane Q.', 'Lee, Min-Jun'],
      year: 2021,
      container: 'Journal of Memory',
      pages: '10-22',
      doi: '10.1000/jm.1',
    })
    expect(formatApa(s)).toBe(
      'Smith, J. Q., & Lee, M. J. (2021). Spaced repetition and recall. Journal of Memory, 10-22. https://doi.org/10.1000/jm.1',
    )
  })
  it('puts the title first and uses n.d. when there is no author or year', () => {
    expect(formatApa(src(1, { kind: 'web', title: 'A page', url: 'https://a.org/p' }))).toBe(
      'A page. (n.d.). https://a.org/p',
    )
  })
  it('formats a book with an organisation author', () => {
    expect(
      formatApa(
        src(1, {
          kind: 'book',
          title: 'Guide',
          authors: ['World Health Organization'],
          year: 2019,
          publisher: 'WHO Press',
        }),
      ),
    ).toBe('World Health Organization. (2019). Guide. WHO Press.')
  })
  it('shows twenty authors with an ellipsis after nineteen', () => {
    const authors = Array.from({ length: 21 }, (_, i) => `Name${i}, A`)
    const out = formatApa(src(1, { title: 'X', authors, year: 2020 }))
    expect(out.startsWith('Name0, A., Name1, A.')).toBe(true)
    expect(out).toContain('. . . Name20, A.')
    expect(out).not.toContain('Name19, A.')
  })
})

describe('MLA (REF-002)', () => {
  const now = new Date('2026-12-02T00:00:00Z')
  it('formats a web page with an access date', () => {
    expect(
      formatMla(
        src(1, {
          kind: 'web',
          title: 'A page',
          authors: ['Doe, John'],
          container: 'Site',
          year: 2024,
          url: 'https://a.org/p',
        }),
        now,
      ),
    ).toBe('Doe, John. "A page." Site, 2024, a.org/p. Accessed December 2, 2026.')
  })
  it('uses et al for three or more authors and italic-free book titles', () => {
    expect(
      formatMla(
        src(1, {
          kind: 'book',
          title: 'Big Book',
          authors: ['A, B', 'C, D', 'E, F'],
          publisher: 'Press',
          year: 2000,
        }),
        now,
      ),
    ).toBe('A, B, et al. Big Book. Press, 2000.')
  })
  it('joins two authors with and', () => {
    expect(formatMla(src(1, { title: 'T', authors: ['Abe, Bo', 'Cy, Di'] }), now)).toBe(
      'Abe, Bo, and Di Cy. "T."',
    )
  })
})

describe('BibTeX and RIS (REF-003, REF-004)', () => {
  const s = src(1, {
    title: 'Spaced repetition',
    authors: ['Smith, Jane', 'Lee, Min'],
    year: 2021,
    container: 'J Mem',
    pages: '10–22',
    doi: 'https://doi.org/10.1000/a',
  })
  it('builds unique cite keys', () => {
    const taken = new Set<string>()
    const k1 = bibtexKey(s, taken)
    taken.add(k1)
    expect(k1).toBe('smith2021spaced')
    expect(bibtexKey(s, taken)).toBe('smith2021spaced2')
    expect(bibtexKey(src(2, { title: 'a b' }))).toBe('anonndtitle'.replace('title', 'untitled'))
  })
  it('writes bibtex with escaped braces, double-dash pages and a bare doi', () => {
    const out = formatBibtex({ ...s, title: 'A {weird} title' }, 'k')
    expect(out).toContain('@article{k,')
    expect(out).toContain('author = {Smith, Jane and Lee, Min}')
    expect(out).toContain('title = {A \\{weird\\} title}')
    expect(out).toContain('pages = {10--22}')
    expect(out).toContain('doi = {10.1000/a}')
    expect(out).not.toContain('publisher')
  })
  it('writes a ris record with crlf and start and end pages', () => {
    const out = formatRis(s)
    expect(out.split('\r\n')[0]).toBe('TY  - JOUR')
    expect(out).toContain('AU  - Smith, Jane\r\nAU  - Lee, Min')
    expect(out).toContain('SP  - 10\r\nEP  - 22')
    expect(out.endsWith('ER  - ')).toBe(true)
  })
})

describe('formatBibliography', () => {
  const list = [
    src(1, { title: 'Z', authors: ['Zed, A'], year: 2020 }),
    src(2, { title: 'A', authors: ['Abe, B'], year: 2019 }),
    src(3, { title: 'M', authors: ['Abe, B'], year: 2010 }),
  ]
  it('orders apa by author, then year', () => {
    const out = formatBibliography(list, 'apa').split('\n\n')
    expect(out[0]).toContain('(2010)')
    expect(out[1]).toContain('(2019)')
    expect(out[2]).toContain('Zed')
  })
  it('keeps library order for bibtex and gives colliding keys a suffix', () => {
    const same = [
      src(1, { title: 'Same title', authors: ['A, B'], year: 2020 }),
      src(2, { title: 'Same title', authors: ['A, B'], year: 2020 }),
    ]
    const out = formatBibliography(same, 'bibtex')
    expect(out).toContain('@article{a2020same,')
    expect(out).toContain('@article{a2020same2,')
  })
  it('separates ris records with a blank line', () => {
    expect(formatBibliography(list, 'ris').split('\r\n\r\n')).toHaveLength(3)
  })
})
