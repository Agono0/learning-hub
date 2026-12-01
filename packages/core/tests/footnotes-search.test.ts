import { describe, expect, it } from 'vitest'
import { hitCount, hitLabel, jumpTarget, searchFootnotes } from '../src/footnotes/search'

const NOTES = [
  { label: 'a', number: 1, body: 'الكِتَاب مفيد جدا' },
  { label: 'b', number: 2, body: 'A second note about cells.' },
  { label: 'c', number: 3, body: 'وهذا الكتاب أقل تفصيلا' },
]
const MARKERS = [{ label: 'a', chapterId: 'ch1', offset: 30 }]

describe('searching notes (FTR-006 rules 1 and 4)', () => {
  it('finds a note written with marks from a query without them', () => {
    const hits = searchFootnotes(NOTES, 'كتاب')
    expect(hits.map((hit) => hit.label)).toEqual(['a', 'c'])
    expect(hits[0]!.kind).toBe('footnote')
  })

  it('labels the hit as a footnote with its number', () => {
    const hits = searchFootnotes(NOTES, 'cells')
    expect(hitLabel(hits[0]!)).toEqual({ key: 'l6.footnotes.hit', number: 2 })
  })

  it('returns nothing for an empty query rather than everything', () => {
    expect(searchFootnotes(NOTES, '  ')).toEqual([])
  })
})

describe('filter and counts (FTR-006 rules 3 and 5)', () => {
  it('does not search notes when the reader turned that off', () => {
    expect(searchFootnotes(NOTES, 'cells', { includeNotes: false })).toEqual([])
  })

  it('counts notes, not matches, and respects a limit', () => {
    const hits = searchFootnotes(NOTES, 'كتاب')
    expect(hits).toHaveLength(2)
    expect(hitCount(hits)).toBe(2)
    expect(searchFootnotes(NOTES, 'كتاب', { limit: 1 })).toHaveLength(1)
  })
})

describe('jumping (FTR-006 rule 2)', () => {
  it('jumps to the marker, and returns null when the marker is gone', () => {
    const hit = searchFootnotes(NOTES, 'كتاب')[0]!
    expect(jumpTarget(hit, MARKERS)).toEqual({ chapterId: 'ch1', offset: 30 })
    expect(jumpTarget(searchFootnotes(NOTES, 'cells')[0]!, MARKERS)).toBeNull()
  })
})
