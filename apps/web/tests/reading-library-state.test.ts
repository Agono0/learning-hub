import { describe, expect, it } from 'vitest'
import {
  isCurrentLibraryScope,
  libraryRequestUrl,
  librarySourceLayout,
  mergeLibraryPages,
  normalizeLibraryScope,
  selectedOutsideLibrary,
  type LibrarySource,
} from '../src/lib/reading-library-state'
const scope = { query: '  literal%_  ', kind: 'pdf', status: 'done' }
const source = (id: number): LibrarySource => ({
  id,
  title: `Source ${id}`,
  kind: 'pdf',
  status: 'done',
  priority: 1,
  position: 0,
})
describe('Reading library request state', () => {
  it('normalizes and encodes literal title search without widening valid filters', () => {
    expect(normalizeLibraryScope(scope)).toEqual({ ...scope, query: 'literal%_' })
    const url = new URL(libraryRequestUrl(scope, 24), 'http://localhost')
    expect(url.searchParams.get('q')).toBe('literal%_')
    expect(url.searchParams.get('offset')).toBe('24')
    expect(libraryRequestUrl(scope, 24)).toBe(libraryRequestUrl(scope, 24))
  })
  it('gives each scope its own identity and rejects stale scope', () => {
    expect(isCurrentLibraryScope(scope, { ...scope, query: 'literal%_' })).toBe(true)
    expect(isCurrentLibraryScope(scope, { ...scope, kind: 'article' })).toBe(false)
    expect(isCurrentLibraryScope(scope, { ...scope, status: 'all' })).toBe(false)
  })
  it('deduplicates shifted pages and preserves the current selected source id', () => {
    const rows = mergeLibraryPages([
      { sources: [source(3), source(2)], hasMore: true, nextOffset: 2 },
      { sources: [source(2), source(1)], hasMore: false, nextOffset: null },
    ])
    expect(rows.map((row) => row.id)).toEqual([3, 2, 1])
    expect(selectedOutsideLibrary(8, rows)).toBe(true)
    expect(selectedOutsideLibrary(2, rows)).toBe(false)
    expect(selectedOutsideLibrary(null, rows)).toBe(false)
  })
})

describe('Reading library layout marker', () => {
  it('marks a book with stored pages as fixed and reports its count', () => {
    expect(librarySourceLayout({ ...source(1), pageCount: 128 })).toEqual({ fixed: true, pageCount: 128 })
  })
  it('treats missing, zero, negative and non-numeric counts as reflowable', () => {
    for (const pageCount of [undefined, 0, -3, Number.NaN]) {
      expect(librarySourceLayout({ ...source(1), pageCount })).toEqual({ fixed: false, pageCount: 0 })
    }
  })
  it('drops a fractional count to a whole page', () => {
    expect(librarySourceLayout({ ...source(1), pageCount: 7.9 }).pageCount).toBe(7)
  })
})
