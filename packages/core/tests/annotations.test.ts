import { describe, expect, it } from 'vitest'
import {
  ANNOTATION_CSV_COLUMNS,
  CSV_BOM,
  annotationsToCitations,
  annotationsToCsv,
  annotationsToMarkdown,
} from '../src/annotations/export'
import {
  MAX_BULK_CARD_DRAFTS,
  countAnnotations,
  draftCardsFromAnnotations,
  filterAnnotations,
  invertSelection,
  selectAllIds,
} from '../src/annotations/filter'
import { searchAnnotations } from '../src/annotations/search'
import type { AnnotationRecord } from '../src/annotations/types'

let n = 0
function rec(p: Partial<AnnotationRecord> = {}): AnnotationRecord {
  n += 1
  return {
    id: n,
    sourceId: 1,
    sourceTitle: 'Deep Work',
    sourceUrl: null,
    sourceAddedAt: '2026-11-01T10:00:00.000Z',
    sourceLastReadAt: null,
    text: `quote ${n}`,
    note: null,
    triaged: 0,
    cardId: null,
    createdAt: '2026-11-10T08:00:00.000Z',
    ...p,
  }
}

describe('filter and counts (ANN-005)', () => {
  const rows = [
    rec({ triaged: 0 }),
    rec({ triaged: 1, cardId: 9 }),
    rec({ triaged: 1, createdAt: '2026-11-20T00:00:00.000Z' }),
    rec({ triaged: 2, sourceId: 2 }),
  ]
  it('combines filters with AND and bounds dates by calendar day, inclusive', () => {
    expect(filterAnnotations(rows, { states: ['kept'] })).toHaveLength(2)
    expect(filterAnnotations(rows, { states: ['kept'], card: 'linked' })).toHaveLength(1)
    expect(filterAnnotations(rows, { from: '2026-11-20' })).toHaveLength(1)
    expect(filterAnnotations(rows, { to: '2026-11-10' })).toHaveLength(3)
    expect(filterAnnotations(rows, { sourceId: 2 })).toHaveLength(1)
    expect(filterAnnotations(rows, { from: 'garbage' })).toHaveLength(4)
  })
  it('counts each option with the other groups applied and its own group open', () => {
    const c = countAnnotations(rows, { states: ['kept'], card: 'unlinked' })
    expect(c.total).toBe(1)
    expect(c.state).toEqual({ new: 1, kept: 1, discarded: 1 })
    expect(c.card).toEqual({ linked: 1, unlinked: 1 })
  })
  it('selects all filtered and inverts within the filtered set only', () => {
    const filtered = filterAnnotations(rows, { states: ['kept'] })
    const all = selectAllIds(filtered)
    expect([...all].sort()).toEqual(filtered.map((r) => r.id).sort())
    const one = new Set([filtered[0]!.id])
    expect([...invertSelection(filtered, one)]).toEqual([filtered[1]!.id])
    expect(invertSelection(filtered, all).size).toBe(0)
  })
  it('caps card drafts at 50 and skips highlights that already have a card', () => {
    const many = Array.from({ length: 60 }, () => rec())
    many.push(rec({ cardId: 3 }))
    const d = draftCardsFromAnnotations(many)
    expect(MAX_BULK_CARD_DRAFTS).toBe(50)
    expect(d.drafts).toHaveLength(50)
    expect(d.skippedLinked).toBe(1)
    expect(d.skippedOverCap).toBe(10)
  })
})

describe('export (ANN-009)', () => {
  const rows = [
    rec({ sourceId: 1, sourceTitle: 'Deep Work', text: 'Focus wins.\nSecond line', note: 'why' }),
    rec({
      sourceId: 2,
      sourceTitle: 'الكتاب',
      sourceUrl: 'https://example.com/a',
      text: 'النص العربي',
      cardId: 4,
    }),
    rec({ sourceId: 1, sourceTitle: 'Deep Work', text: '=HYPERLINK("x")' }),
  ]
  it('groups markdown by document, keeps Arabic unescaped and says metadata is incomplete', () => {
    const md = annotationsToMarkdown(rows)
    expect(md.indexOf('## Deep Work')).toBeLessThan(md.indexOf('## الكتاب'))
    expect(md.match(/## Deep Work/g)).toHaveLength(1)
    expect(md).toContain('> Focus wins.\n> Second line')
    expect(md).toContain('Note: why')
    expect(md).toContain('> النص العربي')
    expect(md).toContain('<https://example.com/a>')
    expect(md).toContain('metadata incomplete')
    expect(md).toContain('card 4')
  })
  it('writes the fixed CSV columns with a BOM and neutralizes formulas', () => {
    const csv = annotationsToCsv(rows)
    expect(csv.startsWith(CSV_BOM)).toBe(true)
    expect(csv.slice(1).split('\r\n')[0]).toBe(ANNOTATION_CSV_COLUMNS.join(','))
    expect(csv).toContain('"Focus wins.\nSecond line"')
    expect(csv).toContain(`"'=HYPERLINK(""x"")"`)
    expect(csv).toContain('النص العربي')
  })
  it('lists one citation per document with its highlight count', () => {
    const c = annotationsToCitations(rows)
    expect(c.trim().split('\n')).toHaveLength(2)
    expect(c).toContain('(2 highlights)')
    expect(c).toContain('(1 highlight)')
  })
})

describe('search (ANN-011)', () => {
  it('matches quote, note and title together, with Arabic folding', () => {
    const rows = [
      rec({ text: 'The mind أَحْمَد wrote this', sourceTitle: 'Notes A' }),
      rec({ text: 'unrelated', note: 'remember the Mind map', sourceTitle: 'Notes B' }),
      rec({ text: 'nothing', sourceTitle: 'Mind palace' }),
      rec({ text: 'nothing here', sourceTitle: 'Other' }),
    ]
    const hits = searchAnnotations(rows, 'MIND')
    expect(hits.map((h) => h.field).sort()).toEqual(['note', 'quote', 'title'])
    expect(searchAnnotations(rows, 'احمد')).toHaveLength(1)
    expect(searchAnnotations(rows, 'mind wrote')).toHaveLength(1)
    expect(searchAnnotations(rows, '   ')).toEqual([])
  })
  it('marks the matched term in the ORIGINAL text, diacritics included', () => {
    const [hit] = searchAnnotations([rec({ text: 'قال أَحْمَد ذلك' })], 'احمد')
    const r = hit!.ranges[0]!
    expect('قال أَحْمَد ذلك'.slice(r.start, r.end)).toBe('أَحْمَد')
    expect(
      hit!.snippet.text.slice(hit!.snippet.ranges[0]!.start, hit!.snippet.ranges[0]!.end),
    ).toBe('أَحْمَد')
  })
  it('ranks by source recency first, then match quality', () => {
    const old = rec({ text: 'focus focus', sourceId: 1, sourceAddedAt: '2026-01-01T00:00:00.000Z' })
    const recent = rec({ text: 'focus', sourceId: 2, sourceAddedAt: '2026-06-01T00:00:00.000Z' })
    const read = rec({
      text: 'focus',
      sourceId: 3,
      sourceAddedAt: '2026-02-01T00:00:00.000Z',
      sourceLastReadAt: '2026-11-01T00:00:00.000Z',
    })
    expect(
      searchAnnotations([old, recent, read], 'focus').map((h) => h.annotation.sourceId),
    ).toEqual([3, 2, 1])
  })
})
