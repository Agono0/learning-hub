import { describe, expect, it } from 'vitest'
import { searchFootnotes } from '../src/footnotes/search'
import type { FootnoteDocument } from '../src/footnotes/types'

/** Notes 1 and 3 say the same Arabic word with different marks; note 3's marker is gone. */
const DOC: FootnoteDocument = {
  body: 'Text[1] and more[2] and one more[3].',
  markers: [
    { label: '1', at: 4, status: 'linked' },
    { label: '2', at: 15, status: 'linked' },
  ],
  notes: [
    { label: '1', text: 'الكِتَاب مفيد جدا', at: 0 },
    { label: '2', text: 'A second note about cells, and cells again.', at: 20 },
    { label: '3', text: 'وهذا الكتاب أقل تفصيلا', at: 50 },
  ],
  missing: 0,
  orphanNotes: 1,
}

describe('searching notes (FTR-006 rules 1 and 4)', () => {
  it('finds a note written with marks from a query without them', () => {
    const found = searchFootnotes(DOC, 'كتاب')
    expect(found.hits.map((hit) => hit.label)).toEqual(['1', '3'])
    expect(found.hits[0]!.kind).toBe('footnote')
  })

  it('says on the row that the hit is a footnote', () => {
    const found = searchFootnotes(DOC, 'second')
    expect(found.hits[0]!.label).toBe('2')
    expect(found.hits[0]!.kindKey).toBe('footnotes.hit.kind')
  })

  it('returns nothing for an empty query rather than everything', () => {
    expect(searchFootnotes(DOC, '  ')).toEqual({ hits: [], count: 0 })
  })

  it('says so when nothing matched, rather than an empty result that reads as no notes', () => {
    expect(searchFootnotes(DOC, 'nothing like this').emptyKey).toBe('footnotes.search.empty')
  })
})

describe('counts (FTR-006 rules 3 and 5)', () => {
  it('counts notes, not matches', () => {
    const found = searchFootnotes(DOC, 'cells')
    expect(found.count).toBe(1)
    expect(found.hits).toHaveLength(1)
    expect(found.hits[0]!.ranges).toHaveLength(2)
  })
})

describe('jumping (FTR-006 rule 2)', () => {
  it('carries the marker position, and null when the marker is gone', () => {
    expect(searchFootnotes(DOC, 'cells').hits[0]!.markerAt).toBe(15)
    expect(searchFootnotes(DOC, 'تفصيلا').hits[0]!.markerAt).toBeNull()
  })
})
